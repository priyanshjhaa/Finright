import type { Metadata } from "next";
import { Analyzer } from "@/components/analyze/Analyzer";
import { SeedSignoffs } from "@/components/seed/Seeds";
import { llmConfig } from "@/lib/classifier/llm";
import { kb } from "@/lib/kb";
import { samples } from "@/lib/samples";

export const metadata: Metadata = { title: "Decode a rejection" };

export default function AnalyzePage() {
  const llm = llmConfig();
  return (
    <div className="space-y-6">
      <SeedSignoffs />
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Decode a claim rejection</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Paste the remark from EPFO&apos;s claim status. You&apos;ll get the likely cause(s), how confident we are, the fix steps,
          documents needed, and who must act. Personal numbers are masked before anything is analysed.
        </p>
      </div>
      <Analyzer reasons={kb.reasons} samples={samples} aiProvider={llm?.provider ?? null} />
    </div>
  );
}
