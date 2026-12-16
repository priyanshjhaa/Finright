import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseDetailView } from "@/components/cases/CaseDetailView";
import { SeedCase } from "@/components/seed/Seeds";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Case" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <SeedCase id={id} />
      <CaseDetailView key={id} id={id} reasons={kb.reasons} />
    </>
  );
}

export default function CasePage({ params }: PageProps<"/cases/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 rounded-xl bg-slate-200/60 animate-pulse" aria-label="Loading case" />}>
      <Detail params={params} />
    </Suspense>
  );
}
