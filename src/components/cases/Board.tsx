"use client";

import {
  DndContext, PointerSensor, TouchSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { boardQs } from "@/lib/client/keys";
import { applyCaseUpdate, caseQuery } from "@/lib/client/queries";
import type { CaseDetail, CaseSummary } from "@/lib/cases/repo";
import { BOARD_ORDER, STAGE_LABEL, allowedNext, checkTransition, requiresNote, type Stage } from "@/lib/cases/stages";
import { DOC_GATED_STAGES } from "@/lib/cases/documents";

const docsLeft = (c: CaseSummary) => c.docs.total - c.docs.done;
/** Refiling stages stay shut until the case's documents are sorted (the server enforces this too). */
const docLocked = (c: CaseSummary, to: Stage) => DOC_GATED_STAGES.includes(to) && docsLeft(c) > 0;
import type { Reason } from "@/lib/kb/schema";
import { useActingAs } from "@/components/ui/ActingAs";
import { ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { CaseFilters, useCaseQuery } from "./CaseFilters";
import { STAGE_STYLE } from "./StageBadge";
import { TransitionDialog } from "./TransitionDialog";
import { useCases } from "./useCases";

type Pending = { c: CaseSummary; to: Stage };

export function Board({ reasons }: { reasons: Pick<Reason, "id" | "displayName">[] }) {
  const { qs } = useCaseQuery();
  // Stage filter makes no sense on a board: drop it from the query.
  const { cases, setCases, error, reload } = useCases(boardQs(qs));
  const { actorId, experts } = useActingAs();
  const toast = useToast();
  const qc = useQueryClient();
  const [dragging, setDragging] = useState<CaseSummary | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const rName = (id: string) => reasons.find((r) => r.id === id)?.displayName ?? id;

  async function move(c: CaseSummary, to: Stage, note?: string) {
    const check = checkTransition(c.stage, to, note);
    if (!check.ok) {
      if (check.code === "NOTE_REQUIRED") { setPending({ c, to }); return; }
      if (check.code !== "SAME_STAGE") toast(check.message, "error");
      return;
    }
    if (docLocked(c, to)) {
      const n = docsLeft(c);
      toast(`${c.ref}: ${n} document${n > 1 ? "s" : ""} still pending. Open the case to update its checklist.`, "error");
      return;
    }
    if (!actorId) { toast("Pick who you are acting as first.", "error"); return; }
    const before = cases;
    // Optimistic move; reverted if the server disagrees.
    setCases((cs) => cs?.map((x) => (x.id === c.id ? { ...x, stage: to } : x)) ?? null);
    setBusy(true);
    try {
      const updated = await api<CaseDetail>(`/api/cases/${c.id}/transition`, {
        method: "POST",
        json: { to, note: note ?? null, expectedVersion: c.version, actorId },
      });
      applyCaseUpdate(qc, updated);
      toast(`${c.ref} moved to ${STAGE_LABEL[to]}`, "success");
      setPending(null);
    } catch (e) {
      setCases(before);
      const err = e as ApiError;
      toast(err.message, "error");
      if (err.code === "CONFLICT") reload();
    } finally {
      setBusy(false);
    }
  }

  function onDragStart(e: DragStartEvent) {
    setDragging(cases?.find((c) => c.id === e.active.id) ?? null);
  }
  function onDragEnd(e: DragEndEvent) {
    const c = dragging;
    setDragging(null);
    const to = e.over?.id as Stage | undefined;
    if (c && to && to !== c.stage) move(c, to);
  }

  if (error) return <div className="space-y-4"><CaseFilters reasons={reasons} showStage={false} /><ErrorState message={error} onRetry={reload} /></div>;

  return (
    <div className="space-y-4">
      <CaseFilters reasons={reasons} showStage={false} />
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        <div className="-mx-4 px-4 overflow-x-auto pb-4">
          <div className="grid grid-flow-col auto-cols-[minmax(220px,1fr)] gap-3 xl:auto-cols-[minmax(185px,1fr)] xl:gap-2.5 min-w-max lg:min-w-0">
            {BOARD_ORDER.map((stage) => {
              const col = cases?.filter((c) => c.stage === stage) ?? [];
              const state = !dragging ? "idle" : dragging.stage === stage ? "source" : allowedNext(dragging.stage).includes(stage) && !docLocked(dragging, stage) ? "valid" : "invalid";
              return (
                <Column key={stage} stage={stage} count={cases ? col.length : null} state={state}>
                  {!cases ? (
                    <div className="space-y-2 animate-pulse">{[0, 1].map((i) => <div key={i} className="h-24 rounded-lg bg-slate-200/70" />)}</div>
                  ) : col.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">No cases</p>
                  ) : (
                    col.map((c) => (
                      <Card
                        key={c.id}
                        c={c}
                        reasonNames={c.reasons.map((r) => rName(r.reasonId))}
                        expertInitials={experts.find((e) => e.id === c.assignedExpertId)?.initials ?? null}
                        onMove={(to) => (requiresNote(c.stage, to) ? setPending({ c, to }) : move(c, to))}
                        disabled={busy}
                        now={now}
                      />
                    ))
                  )}
                </Column>
              );
            })}
          </div>
        </div>
      </DndContext>
      {pending && (
        <TransitionDialog
          from={pending.c.stage}
          to={pending.to}
          caseRef={pending.c.ref}
          busy={busy}
          onCancel={() => setPending(null)}
          onConfirm={(note) => move(pending.c, pending.to, note)}
        />
      )}
    </div>
  );
}

function Column({ stage, count, state, children }: { stage: Stage; count: number | null; state: "idle" | "source" | "valid" | "invalid"; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const ring =
    state === "valid" ? (isOver ? "ring-2 ring-indigo-300 bg-indigo-50/60" : "ring-2 ring-indigo-200")
    : state === "invalid" ? "opacity-40"
    : "";
  return (
    <section ref={setNodeRef} aria-label={STAGE_LABEL[stage]} className={`flex flex-col rounded-2xl bg-white/45 p-2 backdrop-blur-sm transition ${ring}`}>
      <header className="flex items-center justify-between px-1.5 py-2">
        <h2 className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <span aria-hidden className={`h-2 w-2 rounded-full ${STAGE_STYLE[stage].dot}`} />
          {STAGE_LABEL[stage]}
        </h2>
        <span className="rounded-full bg-white px-2 text-xs text-slate-600">{count ?? "…"}</span>
      </header>
      <div className="flex flex-col gap-2 min-h-24">{children}</div>
    </section>
  );
}

function Card({ c, reasonNames, expertInitials, onMove, disabled, now }: {
  c: CaseSummary; reasonNames: string[]; expertInitials: string | null; onMove: (to: Stage) => void; disabled: boolean; now: number;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: c.id });
  const qc = useQueryClient();
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const days = Math.max(0, Math.floor((now - new Date(c.stageChangedAt).getTime()) / 86_400_000));
  return (
    <article
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      aria-roledescription="Draggable case"
      className={`rounded-lg border border-slate-200 bg-white p-3 shadow-sm cursor-grab active:cursor-grabbing touch-manipulation ${isDragging ? "z-20 shadow-lg ring-2 ring-emerald-400 relative" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <Link href={`/cases/${c.id}`} className="text-sm font-semibold text-emerald-800 hover:underline" onPointerDown={(e) => e.stopPropagation()} onMouseEnter={() => qc.prefetchQuery(caseQuery(c.id))}>
          {c.ref}
        </Link>
        {expertInitials ? (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[10px] font-semibold text-white" title="Assigned expert">{expertInitials}</span>
        ) : (
          <span className="text-[10px] text-slate-400">Unassigned</span>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-800">{c.memberNameMasked}</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {reasonNames.length ? reasonNames.slice(0, 2).map((n) => (
          <span key={n} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">{n}</span>
        )) : <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-800">Needs expert review</span>}
        {reasonNames.length > 2 && <span className="text-[11px] text-slate-500">+{reasonNames.length - 2}</span>}
      </div>
      {c.docs.total > 0 && c.stage !== "SETTLED" && (
        <p className={`mt-2 text-[11px] ${docsLeft(c) ? "text-amber-800" : "text-emerald-700"}`}>
          {docsLeft(c) ? `Docs ${c.docs.done}/${c.docs.total}` : "✓ Docs sorted"}
        </p>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className={`text-[11px] ${days >= 14 && c.stage !== "SETTLED" ? "text-rose-700 font-medium" : "text-slate-400"}`}>
          {days === 0 ? "Today" : `${days}d in stage`}
        </span>
        <select
          aria-label={`Move ${c.ref}`}
          value=""
          disabled={disabled}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          onChange={(e) => e.target.value && onMove(e.target.value as Stage)}
          className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600"
        >
          <option value="">Move to…</option>
          {allowedNext(c.stage).map((s) => (
            <option key={s} value={s} disabled={docLocked(c, s)}>
              {c.stage === "SETTLED" ? "Reopen (Rejected)" : STAGE_LABEL[s]}{docLocked(c, s) ? " (docs pending)" : ""}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
