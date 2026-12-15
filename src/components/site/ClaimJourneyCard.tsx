const STEPS = [
  { date: "2 Oct", title: "Rejected by EPFO", detail: "“Name as per Aadhaar does not match with member records”", tone: "clay" },
  { date: "2 Oct", title: "Cause identified", detail: "Name mismatch — correction needs a joint declaration", tone: "ink" },
  { date: "14 Oct", title: "Correction approved", detail: "Employer verified, EPFO updated the record", tone: "ink" },
  { date: "18 Oct", title: "Claim refiled", detail: "Form 19 · final settlement", tone: "ink" },
  { date: "29 Oct", title: "Settled", detail: "₹3,84,250 credited to account ••4821", tone: "sage" },
] as const;

const DOT = { clay: "bg-clay", ink: "bg-ink/70", sage: "bg-sage" } as const;

/** Illustrative case, shaped like a real record in the expert case tracker. */
export function ClaimJourneyCard() {
  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-accent-soft via-paper to-sage-soft opacity-80 blur-2xl" />
      <figure className="rounded-3xl border border-line bg-white/90 p-6 shadow-[0_1px_2px_rgba(23,25,31,0.04),0_12px_32px_-12px_rgba(23,25,31,0.12)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted">Case R2R-0142 · Final settlement</p>
            <p className="mt-1 font-serif text-xl text-ink">From rejection to payout</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-1 text-xs font-medium text-sage">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" /> Settled
          </span>
        </div>

        <ol className="mt-6 space-y-0">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative grid grid-cols-[3.25rem_1rem_1fr] gap-x-3 pb-5 last:pb-0">
              <span className="pt-0.5 text-right text-xs tabular-nums text-muted">{s.date}</span>
              <span className="relative flex justify-center">
                <span className={`relative z-10 mt-1.5 h-2 w-2 rounded-full ring-4 ring-white ${DOT[s.tone]}`} />
                {i < STEPS.length - 1 && <span aria-hidden className="absolute top-3 bottom-[-0.75rem] w-px bg-line" />}
              </span>
              <span>
                <span className="block text-sm font-medium text-ink">{s.title}</span>
                <span className={`mt-0.5 block text-sm leading-snug ${s.tone === "clay" ? "italic text-muted" : "text-muted"}`}>{s.detail}</span>
              </span>
            </li>
          ))}
        </ol>

        <figcaption className="mt-6 flex items-center justify-between border-t border-line pt-4 text-sm">
          <span className="text-muted">Rejection to payout</span>
          <span className="font-medium text-ink">27 days</span>
        </figcaption>
      </figure>
    </div>
  );
}
