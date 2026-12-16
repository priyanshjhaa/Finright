import Link from "next/link";
import { Suspense } from "react";
import { Glow } from "@/components/site/Glow";
import { Container, Wordmark } from "@/components/site/ui";
import { ActingAsPicker, ActingAsProvider } from "@/components/ui/ActingAs";
import { NavLinks } from "@/components/ui/NavLinks";
import { QueryProvider } from "@/components/ui/QueryProvider";
import { SeedExperts } from "@/components/seed/Seeds";

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
    <SeedExperts />
    <ActingAsProvider>
      <div className="console flex flex-1 flex-col text-slate-900">
        <header className="sticky top-0 z-30 bg-paper/60 backdrop-blur-xl">
          <Container className="max-w-7xl! flex flex-wrap items-center gap-x-6 gap-y-3 py-3 lg:h-16 lg:py-0">
            <Link href="/" aria-label="Finright home" className="flex shrink-0 items-baseline gap-2.5">
              <Wordmark />
              <span className="text-xs uppercase tracking-[0.14em] text-muted lg:hidden xl:inline">Expert console</span>
            </Link>
            <div className="order-3 w-full min-w-0 lg:order-none lg:w-auto lg:flex-1">
              <Suspense fallback={<div className="h-9" />}>
                <NavLinks />
              </Suspense>
            </div>
            <div className="ml-auto lg:ml-0">
              <ActingAsPicker />
            </div>
          </Container>
        </header>

        <main className="relative isolate flex-1 overflow-x-clip">
          <Glow />
          <Container className="max-w-7xl! pt-6 pb-16">
            <p role="note" className="mb-8 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs text-ink-soft shadow-[0_1px_2px_rgba(23,25,31,0.05)]">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-clay" />
              Demo with sample data. Fix steps to be verified by Finright experts.
            </p>
            {children}
          </Container>
        </main>
      </div>
    </ActingAsProvider>
    </QueryProvider>
  );
}
