import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CasesList } from "@/components/cases/CasesList";
import { SkeletonRows } from "@/components/ui/States";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Cases · Rejection to Resolution" };

export default function CasesPage() {
  const reasons = kb.reasons.map((r) => ({ id: r.id, displayName: r.displayName }));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cases</h1>
          <p className="text-sm text-slate-600">Every rejection being worked, from Rejected to Settled.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/cases/board" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50">Board view</Link>
          <Link href="/analyse" className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">+ New from rejection</Link>
        </div>
      </div>
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <CasesList reasons={reasons} />
      </Suspense>
    </div>
  );
}
