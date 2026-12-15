"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { STAGES, STAGE_LABEL } from "@/lib/cases/stages";
import type { Reason } from "@/lib/kb/schema";
import { useActingAs } from "@/components/ui/ActingAs";

/** Search + filters stored in the URL so views are shareable and survive reloads. */
export function useCaseQuery() {
  const sp = useSearchParams();
  const get = (k: string) => sp.get(k) ?? "";
  return { q: get("q"), stage: get("stage"), reason: get("reason"), expert: get("expert"), qs: sp.toString() };
}

export function CaseFilters({ reasons, showStage = true }: { reasons: Pick<Reason, "id" | "displayName">[]; showStage?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const { experts } = useActingAs();
  const [q, setQ] = useState(sp.get("q") ?? "");

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(sp.toString());
    if (v) next.set(k, v); else next.delete(k);
    router.replace(`${path}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  // Debounce search typing.
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q.trim()) set("q", q.trim()); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = ["q", "stage", "reason", "expert"].some((k) => sp.get(k));
  const sel = "rounded-full border border-slate-300 bg-white px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200";
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search ref, name, remark, or full 12-digit UAN"
        aria-label="Search cases"
        className={`${sel} sm:w-80`}
      />
      {showStage && (
        <select value={sp.get("stage") ?? ""} onChange={(e) => set("stage", e.target.value)} className={sel} aria-label="Filter by stage">
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
        </select>
      )}
      <select value={sp.get("reason") ?? ""} onChange={(e) => set("reason", e.target.value)} className={sel} aria-label="Filter by reason">
        <option value="">All reasons</option>
        {reasons.map((r) => <option key={r.id} value={r.id}>{r.displayName}</option>)}
      </select>
      <select value={sp.get("expert") ?? ""} onChange={(e) => set("expert", e.target.value)} className={sel} aria-label="Filter by expert">
        <option value="">All experts</option>
        <option value="unassigned">Unassigned</option>
        {experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
      {active && (
        <button onClick={() => { setQ(""); router.replace(path, { scroll: false }); }} className="text-sm text-emerald-700 hover:underline px-1">
          Clear filters
        </button>
      )}
    </div>
  );
}
