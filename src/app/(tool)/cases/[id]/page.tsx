import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseDetailView } from "@/components/cases/CaseDetailView";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Case · Rejection to Resolution" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CaseDetailView key={id} id={id} reasons={kb.reasons} />;
}

export default function CasePage({ params }: PageProps<"/cases/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 rounded-xl bg-slate-200/60 animate-pulse" aria-label="Loading case" />}>
      <Detail params={params} />
    </Suspense>
  );
}
