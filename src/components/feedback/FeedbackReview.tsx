"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, ErrorState, relativeTime } from "@/components/ui/States";
import { api, ApiError } from "@/lib/client/api";
import type { FeedbackOverview } from "@/lib/feedback/repo";
import { VERDICT_LABEL, type Verdict } from "@/lib/feedback/verdict";
import type { Reason } from "@/lib/kb/schema";

const VERDICT_STYLE: Record<Verdict, string> = {
  correct: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  partly: "bg-amber-50 text-amber-800 ring-amber-200",
  wrong: "bg-rose-50 text-rose-800 ring-rose-200",
  missed: "bg-sky-50 text-sky-800 ring-sky-200",
};

export function FeedbackReview({ reasons }: { reasons: Pick<Reason, "id" | "displayName">[] }) {
  const [onlyCorrections, setOnlyCorrections] = useState(true);
  const [data, setData] = useState<FeedbackOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const name = (id: string) => reasons.find((r) => r.id === id)?.displayName ?? id;

  useEffect(() => {
    let live = true;
    api<FeedbackOverview>(`/api/feedback?corrections=${onlyCorrections ? 1 : 0}`)
      .then((d) => live && (setData(d), setError(null)))
      .catch((e: ApiError) => live && setError(e.message));
    return () => { live = false; };
  }, [onlyCorrections, tick]);

  if (error) return <ErrorState message={error} onRetry={() => { setError(null); setTick((t) => t + 1); }} />;
  if (!data) return <div className="h-64 animate-pulse rounded-xl bg-slate-200/70" aria-label="Loading feedback" />;

  const t = data.totals;
  if (t.total === 0)
    return (
      <EmptyState title="No feedback yet">
        <Link href="/analyse" className="text-indigo-700 hover:underline">Decode a remark</Link> and answer &ldquo;Was this right?&rdquo; under the result.
      </EmptyState>
    );

  const pct = (n: number) => `${Math.round((n / t.total) * 100)}%`;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Answers" value={String(t.total)} sub="remarks reviewed by experts" />
        <Stat label="Decoder right" value={pct(t.correct)} sub={`${t.correct} of ${t.total}`} />
        <Stat label="Partly right" value={String(t.partly)} sub="some reasons missing or extra" />
        <Stat label="Wrong or missed" value={String(t.wrong + t.missed)} sub={`${t.wrong} wrong · ${t.missed} missed`} warn={t.wrong + t.missed > 0} />
      </div>

      {data.byReason.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="font-medium text-slate-800">Where the decoder goes wrong</h2>
          <p className="text-xs text-slate-500">Named wrongly: the decoder said it, the expert disagreed. Missed: the expert added it.</p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-1.5 font-normal">Reason</th>
                <th className="py-1.5 text-right font-normal">Named wrongly</th>
                <th className="py-1.5 text-right font-normal">Missed</th>
              </tr>
            </thead>
            <tbody>
              {data.byReason.slice(0, 8).map((r) => (
                <tr key={r.reasonId} className="border-t border-slate-100">
                  <td className="py-1.5">
                    <Link href={`/knowledge-base?q=${encodeURIComponent(r.reasonId)}`} className="text-slate-800 hover:underline">{name(r.reasonId)}</Link>
                  </td>
                  <td className="py-1.5 text-right tabular-nums text-slate-700">{r.falsePositives || "–"}</td>
                  <td className="py-1.5 text-right tabular-nums text-slate-700">{r.misses || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium text-slate-800">{onlyCorrections ? "Corrections" : "All answers"}</h2>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={onlyCorrections} onChange={(e) => setOnlyCorrections(e.target.checked)} className="accent-indigo-700" />
            Only corrections
          </label>
        </div>
        {data.items.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">No corrections yet: every answer so far says the decoder was right.</p>
        ) : (
          <ul className="space-y-3">
            {data.items.map((f) => (
              <li key={f.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${VERDICT_STYLE[f.verdict]}`}>{VERDICT_LABEL[f.verdict]}</span>
                  <span>{f.expertName ?? "Unknown expert"} · {relativeTime(f.updatedAt)}</span>
                  {f.method === "rules+ai" && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-800 ring-1 ring-violet-200">AI-assisted</span>}
                </div>
                <p className="mt-2 break-words font-mono text-xs leading-relaxed text-slate-700">{f.remarkText}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Chips label="Decoder said" ids={f.predicted.map((p) => p.id)} other={f.correctReasonIds} name={name} empty="No reason" />
                  <Chips label="Expert says" ids={f.correctReasonIds} other={f.predicted.map((p) => p.id)} name={name} empty="Not a known reason" />
                </div>
                {f.note && <p className="mt-2 text-sm text-slate-600">&ldquo;{f.note}&rdquo;</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-serif text-4xl tabular-nums tracking-tight text-slate-900">{value}</p>
      <p className={`text-xs ${warn ? "text-amber-700" : "text-slate-500"}`}>{sub}</p>
    </div>
  );
}

/** Reasons that differ from the other side are emphasised, so the disagreement is visible at a glance. */
function Chips({ label, ids, other, name, empty }: { label: string; ids: string[]; other: string[]; name: (id: string) => string; empty: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {ids.length === 0 ? (
          <span className="text-xs italic text-slate-500">{empty}</span>
        ) : (
          ids.map((id) => (
            <span
              key={id}
              className={`rounded-full px-2.5 py-0.5 text-xs ring-1 ${other.includes(id) ? "bg-slate-50 text-slate-700 ring-slate-200" : "bg-white font-medium text-slate-900 ring-slate-400"}`}
            >
              {name(id)}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
