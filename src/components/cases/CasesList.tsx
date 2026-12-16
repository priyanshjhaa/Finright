"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { caseQuery } from "@/lib/client/queries";
import { CLAIM_TYPE_LABEL } from "@/lib/cases/stages";
import type { Reason } from "@/lib/kb/schema";
import { useActingAs } from "@/components/ui/ActingAs";
import { EmptyState, ErrorState, SkeletonRows, relativeTime } from "@/components/ui/States";
import { CaseFilters, useCaseQuery } from "./CaseFilters";
import { StageBadge } from "./StageBadge";
import { useCases } from "./useCases";

export function CasesList({ reasons }: { reasons: Pick<Reason, "id" | "displayName">[] }) {
  const { qs } = useCaseQuery();
  const { cases, error, loading, reload } = useCases(qs);
  const { expertName } = useActingAs();
  const qc = useQueryClient();
  const warm = (id: string) => () => { qc.prefetchQuery(caseQuery(id)); };
  const rName = (id: string) => reasons.find((r) => r.id === id)?.displayName ?? id;

  return (
    <div className="space-y-4">
      <CaseFilters reasons={reasons} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !cases ? (
        <SkeletonRows rows={6} />
      ) : cases.length === 0 ? (
        <EmptyState title={qs ? "No cases match these filters" : "No cases yet"}>
          {qs ? "Try clearing a filter." : <>Decode a rejection, then use <strong>Create case</strong>.</>}
        </EmptyState>
      ) : (
        <div className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
          <p className="text-xs text-slate-500 mb-2">{cases.length} case{cases.length === 1 ? "" : "s"}</p>
          {/* Desktop table */}
          <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Case</th>
                  <th className="px-4 py-2.5 font-medium">Member</th>
                  <th className="px-4 py-2.5 font-medium">Stage</th>
                  <th className="px-4 py-2.5 font-medium">Reasons</th>
                  <th className="px-4 py-2.5 font-medium">Expert</th>
                  <th className="px-4 py-2.5 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cases.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/cases/${c.id}`} onMouseEnter={warm(c.id)} onFocus={warm(c.id)} className="font-medium text-emerald-800 hover:underline">{c.ref}</Link>
                      <p className="text-xs text-slate-500">{CLAIM_TYPE_LABEL[c.claimType].split(":")[0]}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{c.memberNameMasked}</p>
                      <p className="font-mono text-xs text-slate-500">UAN {c.uanMasked}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StageBadge stage={c.stage} />
                      {c.docs.total > 0 && c.stage !== "SETTLED" && (
                        <p className={`mt-1 text-xs ${c.docs.done < c.docs.total ? "text-amber-800" : "text-emerald-700"}`}>
                          Docs {c.docs.done}/{c.docs.total}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="flex flex-wrap gap-1">
                        {c.reasons.length ? c.reasons.map((r) => (
                          <span key={r.reasonId} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{rName(r.reasonId)}</span>
                        )) : <span className="text-xs text-amber-700">Needs expert review</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{expertName(c.assignedExpertId) ?? <span className="text-slate-400">Unassigned</span>}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{relativeTime(c.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile cards */}
          <ul className="md:hidden space-y-2">
            {cases.map((c) => (
              <li key={c.id}>
                <Link href={`/cases/${c.id}`} onTouchStart={warm(c.id)} className="block rounded-xl border border-slate-200 bg-white p-3 active:bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-emerald-800">{c.ref}</span>
                    <StageBadge stage={c.stage} />
                  </div>
                  <p className="mt-1 text-sm text-slate-800">{c.memberNameMasked} · <span className="font-mono text-xs text-slate-500">{c.uanMasked}</span></p>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-1">{c.reasons.map((r) => rName(r.reasonId)).join(", ") || "Needs expert review"}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {expertName(c.assignedExpertId) ?? "Unassigned"} · {relativeTime(c.updatedAt)}
                    {c.docs.total > 0 && c.stage !== "SETTLED" && ` · Docs ${c.docs.done}/${c.docs.total}`}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
