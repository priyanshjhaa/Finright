import type { Actor, Verification } from "@/lib/kb/schema";

const vStyle: Record<Verification, { label: string; cls: string }> = {
  official: { label: "Official", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  secondary: { label: "Secondary source", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
  needs_expert_verification: { label: "Needs expert verification", cls: "bg-rose-50 text-rose-800 ring-rose-200" },
};

export function VerificationBadge({ v }: { v: Verification }) {
  const s = vStyle[v];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${s.cls}`}>
      {s.label}
    </span>
  );
}

const actorLabel: Record<Actor, string> = { member: "Member", employer: "Employer", epfo: "EPFO", bank: "Bank" };
export function ActorChip({ a, primary }: { a: Actor; primary?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs ${
        primary ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
      }`}
    >
      {actorLabel[a]}
    </span>
  );
}

const statusStyle = {
  current: null,
  legacy: { label: "Largely legacy (rule changed)", cls: "bg-slate-100 text-slate-700 ring-slate-300" },
  rules_in_flux: { label: "Rules in flux", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
} as const;
export function StatusBadge({ status }: { status: keyof typeof statusStyle }) {
  const s = statusStyle[status];
  if (!s) return null;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${s.cls}`}>
      {s.label}
    </span>
  );
}
