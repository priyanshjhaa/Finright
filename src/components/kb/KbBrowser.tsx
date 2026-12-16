"use client";

import { useMemo, useState } from "react";
import type { Reason, Source } from "@/lib/kb/schema";
import { ReasonSignoffCount, StepSignoffLine } from "@/components/signoff/StepSignoff";
import { useSignoffs } from "@/components/signoff/useSignoffs";
import { ActorChip, StatusBadge, VerificationBadge } from "./badges";

type Filter = "all" | "needs_expert" | "needs_signoff" | "legacy_or_flux";

export function KbBrowser({
  reasons, sources, initialQuery = "",
}: { reasons: Reason[]; sources: Source[]; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>("all");
  const sourceById = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const signoffs = useSignoffs().data;

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return reasons.filter((r) => {
      if (filter === "needs_expert" && !r.fixSteps.some((s) => s.verification === "needs_expert_verification")) return false;
      if (filter === "needs_signoff" && !signoffs?.byReason[r.id]?.some((s) => s.state !== "signed_off")) return false;
      if (filter === "legacy_or_flux" && r.status === "current") return false;
      if (!needle) return true;
      const hay = [
        r.id, r.displayName, r.summary,
        ...r.matchers.strongPhrases, ...r.matchers.keywords, ...r.matchers.hindi,
        ...r.observedRemarks.map((o) => o.text),
      ].join(" ").toLowerCase();
      return hay.includes(needle);
    });
  }, [reasons, q, filter, signoffs]);

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All reasons" },
    { id: "needs_expert", label: "Has steps needing verification" },
    { id: "needs_signoff", label: "Needs sign-off" },
    { id: "legacy_or_flux", label: "Legacy / rules in flux" },
  ];

  return (
    <section aria-label="Rejection reasons">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search reasons, remark text, Hindi keywords…"
          aria-label="Search knowledge base"
          className="w-full sm:max-w-sm rounded-full border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                filter === f.id ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No reasons match “{q}”.{" "}
          <button className="text-emerald-700 underline" onClick={() => { setQ(""); setFilter("all"); }}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((r) => (
            <li key={r.id}>
              <details
                open={!!initialQuery && r.id === initialQuery}
                className="group rounded-xl border border-slate-200 bg-white shadow-sm open:shadow"
              >
                <summary className="cursor-pointer list-none p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{r.displayName}</h3>
                      <code className="text-[11px] text-slate-500">{r.id}</code>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{r.summary}</p>
                    <ReasonSignoffCount reasonId={r.id} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 sm:justify-end sm:shrink-0">
                    {r.whoActs.map((a) => <ActorChip key={a} a={a} primary={a === r.primaryActor} />)}
                    <span className="text-slate-400 group-open:rotate-180 transition ml-1" aria-hidden>▾</span>
                  </div>
                </summary>

                <div className="border-t border-slate-100 p-4 grid gap-6 lg:grid-cols-3">
                  <div className="lg:col-span-2 space-y-5">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Fix steps</h4>
                      <ol className="space-y-3">
                        {r.fixSteps.map((s, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-700">
                              {i + 1}
                            </span>
                            <div className="min-w-0 space-y-1">
                              <p className="text-sm text-slate-800">{s.text}</p>
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <VerificationBadge v={s.verification} />
                                <ActorChip a={s.actor} />
                                {s.sourceIds.map((id) => (
                                  <a key={id} href={`#${id}`} className="text-emerald-700 hover:underline font-mono text-[11px]">
                                    {id}
                                  </a>
                                ))}
                              </div>
                              {s.note && <p className="text-xs text-slate-500 italic">{s.note}</p>}
                              <StepSignoffLine reasonId={r.id} stepIndex={i} editable />
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                    {r.caveats.length > 0 && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
                        {r.caveats.map((c, i) => <p key={i}>⚠️ {c}</p>)}
                      </div>
                    )}
                  </div>

                  <div className="space-y-5 text-sm">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Documents</h4>
                      {r.documentsNeeded.length === 0 ? (
                        <p className="text-slate-500">None specific.</p>
                      ) : (
                        <ul className="space-y-2">
                          {r.documentsNeeded.map((d, i) => (
                            <li key={i}>
                              <p className="text-slate-800">{d.name}</p>
                              {d.when && <p className="text-xs text-slate-500">When: {d.when}</p>}
                              <div className="mt-1"><VerificationBadge v={d.verification} /></div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Typical resolution</h4>
                      <p className="text-slate-800">{r.typicalResolution.text}</p>
                      <p className="text-xs text-slate-500">Estimate: no source publishes timelines</p>
                    </div>
                    {r.observedRemarks.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Remark wording seen</h4>
                        <ul className="space-y-1.5">
                          {r.observedRemarks.map((o, i) => (
                            <li key={i} className="font-mono text-[11px] bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-700 break-words">
                              {o.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <details className="text-xs">
                      <summary className="cursor-pointer text-slate-500 hover:text-slate-700">Matching phrases ({r.matchers.strongPhrases.length + r.matchers.keywords.length + r.matchers.hindi.length})</summary>
                      <div className="mt-2 space-y-2">
                        <PhraseList label="Strong" items={r.matchers.strongPhrases} />
                        <PhraseList label="Keywords" items={r.matchers.keywords} />
                        <PhraseList label="Hindi / Hinglish" items={r.matchers.hindi} />
                        {r.matchers.near?.map((n, i) => (
                          <div key={i}>
                            <p className="text-slate-500 mb-1">Nearby words (medium confidence at most)</p>
                            <p className="text-slate-700">
                              {n.subject.join(" / ")} <span className="text-slate-400">within a few words of</span> {n.problem.join(" / ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    </details>
                    <p className="text-xs text-slate-500">
                      Sources:{" "}
                      {r.sourceIds.map((id, i) => (
                        <span key={id}>
                          {i > 0 && ", "}
                          <a href={`#${id}`} className="text-emerald-700 hover:underline">{sourceById.get(id)?.publisher ?? id}</a>
                        </span>
                      ))}
                      <br />Last verified {r.lastVerified}
                    </p>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PhraseList({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="text-slate-500 mb-1">{label}</p>
      <div className="flex flex-wrap gap-1">
        {items.map((p) => (
          <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{p}</span>
        ))}
      </div>
    </div>
  );
}
