import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Board } from "@/components/cases/Board";
import { SkeletonRows } from "@/components/ui/States";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Board · Rejection to Resolution" };

export default function BoardPage() {
  const reasons = kb.reasons.map((r) => ({ id: r.id, displayName: r.displayName }));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Board</h1>
          <p className="text-sm text-slate-600">
            Drag a card to move it. Only valid next stages light up. Escalating or reopening asks for a reason.
          </p>
        </div>
        <Link href="/cases" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50">List view</Link>
      </div>
      <Suspense fallback={<SkeletonRows rows={4} />}>
        <Board reasons={reasons} />
      </Suspense>
    </div>
  );
}
