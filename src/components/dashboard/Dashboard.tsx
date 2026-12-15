"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { BOARD_ORDER, STAGE_LABEL, type Stage } from "@/lib/cases/stages";
import type { Reason } from "@/lib/kb/schema";
import { STAGE_STYLE } from "@/components/cases/StageBadge";
import { EmptyState, ErrorState } from "@/components/ui/States";

interface Stats {
  stageCounts: Record<Stage, number>;
  topReasons: { reasonId: string; count: number }[];
  totals: { total: number; open: number; unassigned: number; stale: number; settled30: number };
}

export function Dashboard({ reasons }: { reasons: Pick<Reason, "id" | "displayName">[] }) {
  const [data, setData] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    api<Stats>("/api/dashboard")
      .then((d) => live && (setData(d), setError(null)))
      .catch((e: ApiError) => live && setError(e.message));
    return () => { live = false; };
  }, [tick]);

  if (error) return <ErrorState message={error} onRetry={() => { setError(null); setTick((t) => t + 1); }} />;
  if (!data) return <DashboardSkeleton />;
  if (data.totals.total === 0)
    return <EmptyState title="No cases yet">Decode a rejection and save it as a case, and it will show up here.</EmptyState>;

  const name = (id: string) => reasons.find((r) => r.id === id)?.displayName ?? id;
  const t = data.totals;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Open cases" value={t.open} sub={`of ${t.total} total`} href="/cases" hero />
        <Tile label="Settled (last 30 days)" value={t.settled30} href="/cases?stage=SETTLED" />
        <Tile label="Unassigned" value={t.unassigned} sub="open cases" href="/cases?expert=unassigned" warn={t.unassigned > 0} />
        <Tile label="Stuck 14+ days" value={t.stale} sub="in the same stage" href="/cases/board" warn={t.stale > 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BarCard
          title="Cases by stage"
          caption="Current stage of every case"
          total={t.total}
          rows={BOARD_ORDER.map((s) => ({
            key: s, label: STAGE_LABEL[s], value: data.stageCounts[s], href: `/cases?stage=${s}`,
            marker: <span className={`h-2 w-2 rounded-full ${STAGE_STYLE[s].dot}`} aria-hidden />,
          }))}
        />
        <BarCard
          title="Most common rejection reasons"
          caption="Cases citing each reason (a case can have several)"
          total={t.total}
          rows={data.topReasons.map((r) => ({
            key: r.reasonId, label: name(r.reasonId), value: r.count, href: `/cases?reason=${r.reasonId}`,
          }))}
          empty="No reasons recorded yet."
        />
      </div>
    </div>
  );
}

function Tile({ label, value, sub, href, hero, warn }: { label: string; value: number; sub?: string; href: string; hero?: boolean; warn?: boolean }) {
  return (
    <Link href={href} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300 hover:shadow-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-200">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 font-serif tabular-nums tracking-tight ${hero ? "text-5xl" : "text-4xl"} text-slate-900`}>{value}</p>
      {sub && <p className={`text-xs ${warn ? "text-amber-700" : "text-slate-500"}`}>{warn && "⚠ "}{sub}</p>}
    </Link>
  );
}

interface Row { key: string; label: string; value: number; href: string; marker?: React.ReactNode }

/** Single-series horizontal bars: one hue, value at the tip, hover/focus tooltip, links to the filtered list. */
function BarCard({ title, caption, rows, total, empty }: { title: string; caption: string; rows: Row[]; total: number; empty?: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{caption}</p>
        </div>
        <button onClick={() => setAsTable((v) => !v)} className="text-xs text-emerald-700 hover:underline shrink-0">
          {asTable ? "View as chart" : "View as table"}
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">{empty}</p>
      ) : asTable ? (
        <table className="mt-4 w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1 font-medium">Name</th><th className="py-1 text-right font-medium">Cases</th><th className="py-1 text-right font-medium">Share</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.key}><td className="py-1.5"><Link href={r.href} className="hover:underline">{r.label}</Link></td>
                <td className="py-1.5 text-right tabular-nums">{r.value}</td>
                <td className="py-1.5 text-right tabular-nums text-slate-500">{Math.round((r.value / total) * 100)}%</td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul className="mt-4 space-y-1">
          {rows.map((r) => {
            const pct = Math.round((r.value / total) * 100);
            const active = hover === r.key;
            return (
              <li key={r.key} className="relative">
                <Link
                  href={r.href}
                  onMouseEnter={() => setHover(r.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(r.key)}
                  onBlur={() => setHover(null)}
                  aria-label={`${r.label}: ${r.value} case${r.value === 1 ? "" : "s"}, ${pct}% of all cases. Open filtered list.`}
                  className={`grid grid-cols-[minmax(8rem,14rem)_1fr] items-center gap-3 rounded-md px-1.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-200 ${active ? "bg-slate-50" : ""}`}
                >
                  <span className="flex items-center gap-2 text-sm leading-snug text-slate-700">{r.marker}<span>{r.label}</span></span>
                  <span className="flex items-center gap-2">
                    {/* Track: bar length is strictly proportional to the value (max = full track). */}
                    <span className="flex-1">
                      {r.value > 0 && (
                        <span
                          className={`block h-3 rounded-r-[4px] transition-colors ${active ? "bg-indigo-900" : "bg-indigo-700"}`}
                          style={{ width: `${(r.value / max) * 100}%` }}
                        />
                      )}
                    </span>
                    <span className="w-6 text-right text-sm tabular-nums text-slate-800">{r.value}</span>
                  </span>
                </Link>
                {active && (
                  <div role="tooltip" className="pointer-events-none absolute right-2 -top-8 z-10 rounded-md bg-slate-900 px-2.5 py-1 text-xs text-white shadow">
                    {r.label}: <strong>{r.value}</strong> ({pct}% of {total})
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-xl bg-slate-200/70" />)}</div>
      <div className="grid gap-6 lg:grid-cols-2"><div className="h-72 rounded-xl bg-slate-200/70" /><div className="h-72 rounded-xl bg-slate-200/70" /></div>
    </div>
  );
}
