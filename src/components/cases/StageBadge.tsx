import { STAGE_LABEL, type Stage } from "@/lib/cases/stages";

export const STAGE_STYLE: Record<Stage, { badge: string; dot: string; col: string }> = {
  REJECTED: { badge: "bg-rose-50 text-rose-800 ring-rose-200", dot: "bg-rose-500", col: "border-t-rose-400" },
  DOCS_PENDING: { badge: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500", col: "border-t-amber-400" },
  READY_TO_REFILE: { badge: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-sky-500", col: "border-t-sky-400" },
  REFILED: { badge: "bg-indigo-50 text-indigo-800 ring-indigo-200", dot: "bg-indigo-500", col: "border-t-indigo-400" },
  SETTLED: { badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500", col: "border-t-emerald-500" },
  ESCALATED: { badge: "bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200", dot: "bg-fuchsia-500", col: "border-t-fuchsia-500" },
};

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STAGE_STYLE[stage].badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STAGE_STYLE[stage].dot}`} />
      {STAGE_LABEL[stage]}
    </span>
  );
}
