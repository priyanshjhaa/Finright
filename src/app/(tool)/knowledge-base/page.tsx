import type { Metadata } from "next";
import { Suspense } from "react";
import { kb, kbStats } from "@/lib/kb";
import { KbBrowser } from "@/components/kb/KbBrowser";
import { KbBrowserWithQuery } from "@/components/kb/KbBrowserWithQuery";
import { SignoffStat } from "@/components/signoff/StepSignoff";
import { SeedSignoffs } from "@/components/seed/Seeds";

export const metadata: Metadata = { title: "Knowledge base" };

const typeLabel: Record<string, string> = {
  epfo_circular: "EPFO circular",
  government: "Government",
  news: "News",
  secondary_guide: "Secondary guide",
};

const ruleChanges = [
  { date: "16 Jan 2025", text: "Aadhaar-verified UANs issued on/after 1 Oct 2017 can self-correct name, DOB, parents' names, DOJ/DOL", status: "In force" },
  { date: "3 Apr 2025", text: "No cheque-leaf / passbook upload for bank/NPCI-validated accounts; no employer approval for bank seeding", status: "In force" },
  { date: "20 May 2025", text: "Transfer claims not to be rejected solely for overlapping service", status: "In force (as reported)" },
  { date: "1 Aug 2025", text: "UAN allotment & activation only via UMANG Aadhaar Face Authentication", status: "In force" },
  { date: "13 Oct 2025", text: "238th CBT: final-settlement wait 2→12 months; 25% minimum balance; 12-month service for partial withdrawal", status: "In force" },
  { date: "19 Nov 2026", text: "240th CBT: final-settlement wait 12→2 months; minimum balance 25%→10%", status: "Awaiting notification" },
];

export default function KnowledgeBasePage() {
  const s = kbStats();
  const stats = [
    { label: "Rejection reasons", value: s.reasons },
    { label: "Fix steps", value: s.steps },
    { label: "Backed by official source", value: s.official, tone: "text-emerald-700" },
    { label: "Secondary source only", value: s.secondary, tone: "text-sky-700" },
    { label: "Need expert verification", value: s.needsExpert, tone: "text-rose-700" },
  ];

  return (
    <div className="space-y-8">
      <SeedSignoffs />
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">EPFO rejection knowledge base</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Every reason the classifier can return, with fix steps, documents, who must act, and the sources behind each step.
          Fix steps always come from here. The AI never writes them. Experts sign off each step; editing a step clears its sign-off. Version {kb.version}, last reviewed {kb.lastReviewed}.
        </p>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((st) => (
          <div key={st.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <dt className="text-xs text-slate-500">{st.label}</dt>
            <dd className={`mt-1 font-serif text-3xl tracking-tight ${st.tone ?? "text-slate-900"}`}>{st.value}</dd>
          </div>
        ))}
        <SignoffStat />
      </dl>

      <section aria-labelledby="changes" className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 id="changes" className="font-semibold mb-3">Recent EPFO rule changes reflected here</h2>
        <ol className="space-y-2 text-sm">
          {ruleChanges.map((c) => (
            <li key={c.date} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <span className="font-mono text-xs text-slate-500 sm:w-24 shrink-0">{c.date}</span>
              <span className="flex-1 text-slate-800">{c.text}</span>
              <span
                className={`text-xs font-medium ${c.status.startsWith("Awaiting") ? "text-amber-700" : "text-emerald-700"}`}
              >
                {c.status}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Suspense fallback={<KbBrowser reasons={kb.reasons} sources={kb.sources} />}>
        <KbBrowserWithQuery reasons={kb.reasons} sources={kb.sources} />
      </Suspense>

      <section aria-labelledby="sources">
        <h2 id="sources" className="font-semibold mb-3">Sources ({kb.sources.length})</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {kb.sources.map((src) => (
            <li key={src.id} id={src.id} className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-4 target:ring-2 target:ring-emerald-500">
              <div className="flex items-center justify-between gap-2">
                <code className="text-[11px] text-slate-500">{src.id}</code>
                <span className="text-[11px] rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{typeLabel[src.type]}</span>
              </div>
              <a href={src.url} target="_blank" rel="noopener noreferrer" className="mt-1 block font-medium text-sm text-emerald-800 hover:underline">
                {src.title} ↗
              </a>
              <p className="text-xs text-slate-500 mt-0.5">
                {src.publisher}{src.date ? ` · ${src.date}` : ""}{src.reference ? ` · ${src.reference}` : ""}
              </p>
              <p className="text-sm text-slate-700 mt-2">{src.supports}</p>
              {src.note && <p className="text-xs text-amber-800 mt-2">⚠️ {src.note}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
