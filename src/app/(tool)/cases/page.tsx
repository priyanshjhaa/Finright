import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CasesList } from "@/components/cases/CasesList";
import { SeedCases } from "@/components/seed/Seeds";
import { SkeletonRows } from "@/components/ui/States";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Cases" };

export default function CasesPage({ searchParams }: PageProps<"/cases">) {
  const reasons = kb.reasons.map((r) => ({ id: r.id, displayName: r.displayName }));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Cases</h1>
          <p className="text-sm text-slate-600">Every rejection being worked, from Rejected to Settled.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/cases/board" className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50">Board view</Link>
          <Link href="/analyse" className="rounded-full bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700">+ New from rejection</Link>
        </div>
      </div>
      <SeedCases searchParams={searchParams} />
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <CasesList reasons={reasons} />
      </Suspense>
    </div>
  );
}
