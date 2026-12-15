import Link from "next/link";
import { Suspense } from "react";
import { ActingAsPicker, ActingAsProvider } from "@/components/ui/ActingAs";
import { NavLinks } from "@/components/ui/NavLinks";

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <ActingAsProvider>
      <div className="flex-1 flex flex-col bg-slate-50 text-slate-900">
        <div role="note" className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs sm:text-sm px-4 py-2 text-center">
          Demo with sample data. Fix steps to be verified by Finright experts.
        </div>
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="mx-auto max-w-7xl px-4 py-2 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/analyse" className="font-semibold tracking-tight text-slate-900 shrink-0">
              Rejection <span className="text-emerald-600">→</span> Resolution
            </Link>
            <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 min-w-0">
              <Suspense fallback={<div className="h-8" />}>
                <NavLinks />
              </Suspense>
            </div>
            <div className="ml-auto sm:ml-0"><ActingAsPicker /></div>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6">{children}</main>
      </div>
    </ActingAsProvider>
  );
}
