"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { ClassifyResult, Confidence, DetectedReason } from "@/lib/classifier/types";
import { PII_LABEL, type PiiType } from "@/lib/pii/mask";
import type { Actor, Reason } from "@/lib/kb/schema";
import { ActorChip, StatusBadge, VerificationBadge } from "@/components/kb/badges";
import { StepSignoffLine } from "@/components/signoff/StepSignoff";
import { FeedbackBar } from "./FeedbackBar";
import { CreateCaseForm } from "./CreateCaseForm";

const confStyle: Record<Confidence, string> = {
  high: "bg-emerald-600 text-white",
  medium: "bg-amber-500 text-white",
  low: "bg-slate-400 text-white",
};

export function ResultView({
  result, reasons, onTruncate, analysedText,
}: { result: ClassifyResult; reasons: Reason[]; onTruncate: () => void; analysedText: string }) {
  const byId = new Map(reasons.map((r) => [r.id, r]));

  if (result.status === "invalid_input" && result.inputIssue) {
    return (
      <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p>{result.inputIssue.message}</p>
        {result.inputIssue.code === "TOO_LONG" && (
          <button onClick={onTruncate} className="mt-3 rounded-lg bg-white px-3 py-1.5 font-medium ring-1 ring-amber-300 hover:bg-amber-100">
            Use first 10,000 characters
          </button>
        )}
      </div>
    );
  }

  const piiEntries = Object.entries(result.flags.pii) as [PiiType, number][];
  // Only mention the AI when it was (or could have been) relevant to this result.
  const showAi = result.ai.status !== "not_needed" && !(result.ai.status === "not_configured" && result.status === "identified");
  const actors = collectActors(result.reasons, byId);

  return (
    <div className="space-y-4">
      <StatusHeader result={result} />

      {(result.flags.injectionSuspected || piiEntries.length > 0 || showAi) && (
        <div className="grid gap-2">
          {result.flags.injectionSuspected && (
            <Notice tone="rose" icon="🛡️">
              <strong>Possible prompt-injection detected.</strong> Part of the pasted text reads as instructions to an AI.
              Those parts were left out of the analysis, so no reason below comes from them. Only knowledge-base reasons
              can be returned, and fix steps never come from the AI.
            </Notice>
          )}
          {piiEntries.length > 0 && (
            <Notice tone="slate" icon="🔒">
              Masked before analysis: {piiEntries.map(([t, n]) => `${PII_LABEL[t]}${n > 1 ? ` ×${n}` : ""}`).join(", ")}.
            </Notice>
          )}
          {showAi && <AiNotice ai={result.ai} />}
        </div>
      )}

      {actors.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-700 mr-1">Who must act:</span>
          {actors.map(([a, primary]) => <ActorChip key={a} a={a} primary={primary} />)}
          <span className="text-xs text-slate-500 ml-auto">Dark = primary owner for at least one reason</span>
        </div>
      )}

      {result.reasons.map((d) => {
        const r = byId.get(d.id);
        return r ? <ReasonCard key={d.id} d={d} r={r} /> : null;
      })}

      {result.possibleReasons.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium text-slate-700">Possible leads (unconfirmed, not a diagnosis)</p>
          <p className="text-xs text-slate-500 mt-0.5">Weak signals only. An expert should confirm before acting.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {result.possibleReasons.map((p) => (
              <Link key={p.id} href={`/knowledge-base?q=${encodeURIComponent(p.id)}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 hover:bg-slate-200">
                {byId.get(p.id)?.displayName ?? p.id}
                {p.evidence[0] && <span className="text-slate-400"> · “{p.evidence[0]}”</span>}
              </Link>
            ))}
          </div>
        </div>
      )}

      <FeedbackBar key={`fb:${analysedText}`} result={result} reasons={reasons} />

      <CreateCaseForm key={analysedText} rejectionText={analysedText} />

      <details className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-medium text-slate-700">Analysed text (cleaned and PII-masked)</summary>
        <p className="mt-3 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-700">
          <Highlighted text={result.maskedText} marks={result.reasons.flatMap((r) => r.evidence)} />
        </p>
      </details>
    </div>
  );
}

function StatusHeader({ result }: { result: ClassifyResult }) {
  const method = result.method === "rules+ai" ? "Rules + AI-assisted" : "Rules";
  if (result.status === "identified") {
    const n = result.reasons.length;
    const anyAi = result.reasons.some((r) => r.source === "ai");
    const allHigh = result.reasons.every((r) => r.confidence === "high");
    return (
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-serif text-xl text-emerald-900">{n} likely reason{n > 1 ? "s" : ""} identified</p>
          <p className="text-sm text-emerald-800">
            {anyAi
              ? "Includes AI-assisted matches. Verify the evidence before acting."
              : allHigh
                ? "Matched against known EPFO remark wording."
                : "Matched from looser wording, not an exact EPFO remark. Check the evidence before acting."}
          </p>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">{method}</span>
      </div>
    );
  }
  if (result.status === "needs_review") {
    return (
      <div className="rounded-xl bg-amber-50 border border-amber-300 p-4">
        <p className="font-serif text-xl text-amber-900">⚑ Needs expert review</p>
        <p className="text-sm text-amber-900">
          The remark is too vague or the signals too weak to name a cause with confidence. This is not a guess.
          Route it to a Finright expert.
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-slate-100 border border-slate-300 p-4">
      <p className="font-serif text-xl text-slate-900">Couldn&apos;t identify a rejection reason</p>
      <p className="text-sm text-slate-700">
        This doesn&apos;t match any known EPFO rejection reason in the knowledge base. If it is a real rejection, send it for
        <strong> expert review</strong>. It may be a reason we should add.
      </p>
    </div>
  );
}

function AiNotice({ ai }: { ai: ClassifyResult["ai"] }) {
  switch (ai.status) {
    case "not_needed":
      return null;
    case "not_configured":
      return (
        <Notice tone="slate" icon="⚙️">
          Rules-only mode: no AI key is configured. Unclear remarks go straight to expert review.
        </Notice>
      );
    case "used":
      return (
        <Notice tone="violet" icon="✨">
          Rules were unsure, so the AI fallback ({ai.provider}) was consulted. It can only pick reasons from the knowledge base,
          and each pick must quote the text.{ai.detail ? ` ${ai.detail}.` : ""}
        </Notice>
      );
    case "no_match":
      return (
        <Notice tone="violet" icon="✨">
          The AI fallback ({ai.provider}) also found no matching reason.{ai.detail ? ` ${ai.detail}.` : ""}
        </Notice>
      );
    case "unavailable":
      return (
        <Notice tone="amber" icon="⚠️">
          {ai.detail ?? "AI fallback unavailable"}, so these are rules-only results.
        </Notice>
      );
  }
}

function ReasonCard({ d, r }: { d: DetectedReason; r: Reason }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <header className="p-4 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-2xl leading-tight text-slate-900">{r.displayName}</h3>
          {r.id === "UNSPECIFIED_REMARK" ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900">
              Expert review required
            </span>
          ) : (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${confStyle[d.confidence]}`}>
              {d.confidence} confidence
            </span>
          )}
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${d.source === "ai" ? "bg-violet-50 text-violet-800 ring-violet-200" : "bg-slate-50 text-slate-700 ring-slate-200"}`}>
            {d.source === "ai" ? "AI-assisted" : "Rules"}
          </span>
          <StatusBadge status={r.status} />
        </div>
        <p className="mt-1 text-sm text-slate-600">{r.summary}</p>
        {d.evidence.length > 0 && (
          <p className="mt-2 text-xs text-slate-500">
            Matched:{" "}
            {d.evidence.map((e, i) => (
              <mark key={i} className="mr-1.5 rounded bg-yellow-100 px-1 py-0.5 font-mono text-slate-800">{e}</mark>
            ))}
          </p>
        )}
      </header>
      <div className="grid gap-6 p-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h4 className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 mb-2">Step-by-step fix</h4>
          <ol className="space-y-3">
            {r.fixSteps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-800">{i + 1}</span>
                <div className="space-y-1 min-w-0">
                  <p className="text-sm text-slate-800">{s.text}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <ActorChip a={s.actor} />
                    <VerificationBadge v={s.verification} />
                  </div>
                  <StepSignoffLine reasonId={r.id} stepIndex={i} />
                </div>
              </li>
            ))}
          </ol>
          {r.caveats.length > 0 && (
            <div className="mt-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
              {r.caveats.map((c, i) => <p key={i}>⚠️ {c}</p>)}
            </div>
          )}
        </div>
        <div className="space-y-5 text-sm">
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 mb-2">Documents needed</h4>
            {r.documentsNeeded.length ? (
              <ul className="space-y-2">
                {r.documentsNeeded.map((doc, i) => (
                  <li key={i}>
                    <p className="text-slate-800">{doc.name}</p>
                    {doc.when && <p className="text-xs text-slate-500">When: {doc.when}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">None specific</p>
            )}
          </div>
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 mb-2">Who acts</h4>
            <div className="flex flex-wrap gap-1.5">
              {r.whoActs.map((a) => <ActorChip key={a} a={a} primary={a === r.primaryActor} />)}
            </div>
          </div>
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 mb-1">Typical resolution</h4>
            <p className="text-slate-800">{r.typicalResolution.text}</p>
            <p className="text-xs text-slate-500">Estimate</p>
          </div>
          <Link href={`/knowledge-base?q=${encodeURIComponent(r.id)}`} className="inline-block text-xs text-emerald-700 hover:underline">
            Sources &amp; details in knowledge base →
          </Link>
        </div>
      </div>
    </article>
  );
}

function Notice({ tone, icon, children }: { tone: "rose" | "slate" | "violet" | "amber"; icon: string; children: ReactNode }) {
  const cls = {
    rose: "bg-rose-50 border-rose-200 text-rose-900",
    slate: "bg-white border-slate-200 text-slate-700",
    violet: "bg-violet-50 border-violet-200 text-violet-900",
    amber: "bg-amber-50 border-amber-200 text-amber-900",
  }[tone];
  return (
    <div className={`rounded-lg border px-3 py-2 text-sm flex gap-2 ${cls}`}>
      <span aria-hidden>{icon}</span>
      <div>{children}</div>
    </div>
  );
}

function Highlighted({ text, marks }: { text: string; marks: string[] }) {
  const ranges: [number, number][] = [];
  for (const m of marks) {
    if (!m) continue;
    let i = text.indexOf(m);
    while (i >= 0) { ranges.push([i, i + m.length]); i = text.indexOf(m, i + m.length); }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let pos = 0;
  ranges.forEach(([s, e], k) => {
    if (s < pos) return;
    if (s > pos) out.push(text.slice(pos, s));
    out.push(<mark key={k} className="rounded bg-yellow-100 px-0.5">{text.slice(s, e)}</mark>);
    pos = e;
  });
  out.push(text.slice(pos));
  return <>{out}</>;
}

function collectActors(found: DetectedReason[], byId: Map<string, Reason>): [Actor, boolean][] {
  const order: Actor[] = ["member", "employer", "epfo", "bank"];
  const acts = new Set<Actor>();
  const primary = new Set<Actor>();
  for (const d of found) {
    const r = byId.get(d.id);
    if (!r) continue;
    r.whoActs.forEach((a) => acts.add(a));
    primary.add(r.primaryActor);
  }
  return order.filter((a) => acts.has(a)).map((a) => [a, primary.has(a)]);
}
