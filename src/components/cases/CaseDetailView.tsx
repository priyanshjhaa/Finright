"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { applyCaseUpdate, caseQuery } from "@/lib/client/queries";
import { useSeededQuery } from "@/components/seed/gate";
import type { CaseDetail, CaseEventView } from "@/lib/cases/repo";
import { CLAIM_TYPE_LABEL, STAGE_LABEL, allowedNext, requiresNote, type Stage } from "@/lib/cases/stages";
import type { Reason } from "@/lib/kb/schema";
import { ActorChip, VerificationBadge } from "@/components/kb/badges";
import { useActingAs } from "@/components/ui/ActingAs";
import { ErrorState, relativeTime } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { StageBadge } from "./StageBadge";
import { TransitionDialog } from "./TransitionDialog";
import { DocumentChecklist } from "./DocumentChecklist";
import { DOC_GATED_STAGES, docProgress } from "@/lib/cases/documents";

export function CaseDetailView({ id, reasons }: { id: string; reasons: Reason[] }) {
  const qc = useQueryClient();
  const q = useSeededQuery("case", caseQuery(id));
  // Unsaved edits to the notes; null = not editing, so the box follows the latest saved notes.
  const [draft, setDraft] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{ message: string; latest: CaseDetail } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingTo, setPendingTo] = useState<Stage | null>(null);
  const { actorId, experts } = useActingAs();
  const toast = useToast();
  const byId = new Map(reasons.map((r) => [r.id, r]));

  if (!q.data && q.isError) {
    const err = q.error instanceof ApiError ? q.error : null;
    return err?.status === 404 ? (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="font-medium text-slate-800">Case not found</p>
        <p className="mt-1 text-sm text-slate-500">It may have been removed, or the link is wrong.</p>
        <Link href="/cases" className="mt-4 inline-block text-sm text-emerald-700 hover:underline">← Back to cases</Link>
      </div>
    ) : (
      <ErrorState message={err?.message ?? "Couldn't load this case."} onRetry={() => q.refetch()} />
    );
  }
  if (!q.data) return <DetailSkeleton />;

  const c = q.data;
  const docsLeft = docProgress(c.documents).pending.length;
  const docLocked = (s: Stage) => DOC_GATED_STAGES.includes(s) && docsLeft > 0;
  const notes = draft ?? c.notes;
  const notesDirty = draft !== null && draft !== c.notes;
  const setNotes = (v: string) => setDraft(v);

  function handleError(e: unknown) {
    const err = e as ApiError;
    if (err.code === "CONFLICT" && err.data) {
      setConflict({ message: err.message, latest: err.data as CaseDetail });
    } else {
      toast(err.message, "error");
    }
  }

  async function transition(to: Stage, note?: string) {
    if (!actorId) return toast("Pick who you are acting as first.", "error");
    setBusy(true);
    try {
      const updated = await api<CaseDetail>(`/api/cases/${c.id}/transition`, {
        method: "POST", json: { to, note: note ?? null, expectedVersion: c.version, actorId },
      });
      applyCaseUpdate(qc, updated);
      setPendingTo(null);
      toast(`Moved to ${STAGE_LABEL[to]}`, "success");
    } catch (e) {
      setPendingTo(null);
      handleError(e);
    } finally {
      setBusy(false);
    }
  }

  async function patch(body: { notes?: string; assignedExpertId?: string | null }) {
    if (!actorId) return toast("Pick who you are acting as first.", "error");
    setBusy(true);
    try {
      const updated = await api<CaseDetail>(`/api/cases/${c.id}`, {
        method: "PATCH", json: { ...body, expectedVersion: c.version, actorId },
      });
      applyCaseUpdate(qc, updated);
      if (body.notes !== undefined) setDraft(null);
      toast(body.notes !== undefined ? "Notes saved" : "Assignment updated", "success");
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Link href="/cases" className="text-sm text-slate-500 hover:text-slate-800">← All cases</Link>

      {conflict && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Someone else updated this case</p>
          <p className="mt-0.5">{conflict.message}</p>
          <p className="mt-1">
            Now: <strong>{STAGE_LABEL[conflict.latest.stage]}</strong>
            {conflict.latest.notes !== c.notes && " · notes changed"}
            {notesDirty && ". Your unsaved notes are kept in the editor."}
          </p>
          <button
            onClick={() => { applyCaseUpdate(qc, conflict.latest); setConflict(null); }}
            className="mt-3 rounded-lg bg-white px-3 py-1.5 font-medium ring-1 ring-amber-300 hover:bg-amber-100"
          >
            Load latest version
          </button>
        </div>
      )}

      <header className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">{c.ref}</h1>
          <StageBadge stage={c.stage} />
          <span className="text-xs text-slate-500">in stage {relativeTime(c.stageChangedAt).replace(" ago", "")}</span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          <Field label="Member">{c.memberNameMasked}</Field>
          <Field label="UAN"><span className="font-mono">{c.uanMasked}</span></Field>
          <Field label="Claim type">{CLAIM_TYPE_LABEL[c.claimType]}</Field>
          <Field label="Assigned expert">
            <select
              value={c.assignedExpertId ?? ""}
              disabled={busy || !!conflict}
              onChange={(e) => patch({ assignedExpertId: e.target.value || null })}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
              aria-label="Assigned expert"
            >
              <option value="">Unassigned</option>
              {experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </Field>
        </dl>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-2">Move to</p>
          <div className="flex flex-wrap gap-2">
            {allowedNext(c.stage).map((s) => (
              <button
                key={s}
                disabled={busy || !!conflict || docLocked(s)}
                title={docLocked(s) ? `${docsLeft} document${docsLeft > 1 ? "s" : ""} still pending` : undefined}
                onClick={() => (requiresNote(c.stage, s) ? setPendingTo(s) : transition(s))}
                className={`rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50 ${
                  s === "ESCALATED" ? "bg-white text-fuchsia-800 ring-1 ring-fuchsia-300 hover:bg-fuchsia-50"
                  : c.stage === "SETTLED" ? "bg-white text-rose-800 ring-1 ring-rose-300 hover:bg-rose-50"
                  : "bg-slate-900 text-white hover:bg-slate-700"
                }`}
              >
                {c.stage === "SETTLED" ? "Reopen case…" : s === "ESCALATED" ? "Escalate…" : `→ ${STAGE_LABEL[s]}`}
              </button>
            ))}
          </div>
          {allowedNext(c.stage).some(docLocked) && (
            <p className="mt-2 text-xs text-amber-800">
              {allowedNext(c.stage).filter(docLocked).map((s) => STAGE_LABEL[s]).join(" and ")} unlocks when every document below is
              received or marked not needed ({docsLeft} pending).
            </p>
          )}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="font-semibold">Detected reasons</h2>
            {c.classification.status !== "identified" && (
              <p className="mt-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
                ⚑ {c.classification.status === "needs_review" ? "Needs expert review: signals were weak or vague." : "No known reason was detected. Expert review needed."}
              </p>
            )}
            <div className="mt-3 space-y-3">
              {c.reasons.map((cr) => {
                const r = byId.get(cr.reasonId);
                if (!r) return null;
                return (
                  <details key={cr.reasonId} className="group rounded-lg border border-slate-200" open={c.reasons.length === 1}>
                    <summary className="cursor-pointer list-none p-3 flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-900">{r.displayName}</span>
                      <span className="text-xs rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{cr.confidence}{cr.source === "ai" ? " · AI-assisted" : ""}</span>
                      <span className="ml-auto text-slate-400 group-open:rotate-180 transition" aria-hidden>▾</span>
                    </summary>
                    <ol className="space-y-2 border-t border-slate-100 p-3">
                      {r.fixSteps.map((s, i) => (
                        <li key={i} className="flex gap-2 text-sm">
                          <span className="text-slate-400 w-4 shrink-0">{i + 1}.</span>
                          <div className="space-y-1">
                            <p className="text-slate-800">{s.text}</p>
                            <div className="flex gap-1.5"><ActorChip a={s.actor} /><VerificationBadge v={s.verification} /></div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </details>
                );
              })}
            </div>
          </section>

          <DocumentChecklist
            c={c}
            reasonName={(id) => byId.get(id)?.displayName ?? id}
            onUpdated={(u) => applyCaseUpdate(qc, u)}
            locked={!!conflict}
          />

          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="font-semibold">Rejection remark <span className="text-xs font-normal text-slate-500">(PII-masked)</span></h2>
            <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700">{c.rejectionText}</p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Notes</h2>
              {notesDirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              maxLength={5000}
              placeholder="What's been done, what's pending, who to chase…"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              aria-label="Case notes"
            />
            <div className="mt-2 flex justify-end gap-2">
              {notesDirty && <button onClick={() => setDraft(null)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Discard</button>}
              <button
                disabled={!notesDirty || busy || !!conflict}
                onClick={() => patch({ notes })}
                className="rounded-full bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
              >
                Save notes
              </button>
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 h-fit" aria-labelledby="activity">
          <h2 id="activity" className="font-semibold">Activity</h2>
          <ol className="mt-3 space-y-4">
            {c.events.map((e) => <EventItem key={e.id} e={e} />)}
          </ol>
        </section>
      </div>

      {pendingTo && (
        <TransitionDialog from={c.stage} to={pendingTo} caseRef={c.ref} busy={busy} onCancel={() => setPendingTo(null)} onConfirm={(n) => transition(pendingTo, n)} />
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-slate-800">{children}</dd>
    </div>
  );
}

function EventItem({ e }: { e: CaseEventView }) {
  const title =
    e.type === "created" ? "Case created"
    : e.type === "reopened" ? "Reopened"
    : e.type === "stage_changed" ? `${STAGE_LABEL[e.fromStage!]} → ${STAGE_LABEL[e.toStage!]}`
    : e.type === "assigned" ? e.message ?? "Assignment changed"
    : e.type === "document_updated" ? e.message ?? "Documents updated"
    : "Notes updated";
  const dot = e.type === "reopened" ? "bg-rose-500" : e.type === "stage_changed" ? "bg-emerald-500" : "bg-slate-300";
  return (
    <li className="flex gap-3">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} />
      <div className="min-w-0 text-sm">
        <p className="text-slate-800">{title}</p>
        {e.message && e.type !== "assigned" && e.type !== "note_updated" && e.type !== "document_updated" && <p className="text-slate-600 text-xs mt-0.5">“{e.message}”</p>}
        <p className="text-xs text-slate-400 mt-0.5" title={new Date(e.createdAt).toLocaleString("en-IN")}>
          {e.actorName ?? "System"} · {relativeTime(e.createdAt)}
        </p>
      </div>
    </li>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading case">
      <div className="h-4 w-24 rounded bg-slate-200" />
      <div className="h-40 rounded-xl bg-slate-200/70" />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-64 rounded-xl bg-slate-200/70 lg:col-span-2" />
        <div className="h-64 rounded-xl bg-slate-200/50" />
      </div>
    </div>
  );
}
