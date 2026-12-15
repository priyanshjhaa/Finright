import type { Metadata } from "next";
import { Arrow, ButtonLink, Check, Container, Eyebrow, MockNote } from "@/components/site/ui";

export const metadata: Metadata = { title: "Pricing" };

const PLANS = [
  {
    name: "Health check",
    price: "Free",
    blurb: "See every issue on your PF in one clear report.",
    features: ["Full PF history review", "Every issue, with who has to act", "15-minute call with an expert"],
    cta: { href: "/pf-report", label: "Start free" },
  },
  {
    name: "Claim resolution",
    price: "Fixed fee",
    note: "Quoted after your health check",
    blurb: "We take the case on and see it through to payout.",
    features: [
      "A dedicated PF expert",
      "Corrections, forms and refiling",
      "Employer and EPFO follow-ups",
      "Status updates until payout",
      "Full refund if unresolved",
    ],
    cta: { href: "/contact", label: "Talk to an expert" },
    featured: true,
  },
  {
    name: "Complex cases",
    price: "Custom quote",
    blurb: "For the cases that have been stuck for years.",
    features: ["Multiple unmerged member IDs", "Closed or unresponsive employers", "Exempted PF trusts", "Nominee and family claims"],
    cta: { href: "/contact", label: "Tell us about it" },
  },
];

const PROMISES = [
  "Settlement or a full refund",
  "The complete price, before we start",
  "No extra charges midway",
  "One named expert on your case",
  "Everything handled end to end",
];

export default function PricingPage() {
  return (
    <Container className="pt-14 sm:pt-20">
      <div className="mx-auto max-w-2xl text-center rise">
        <Eyebrow>Pricing</Eyebrow>
        <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink sm:text-5xl">
          Resolved, <em>or your money back.</em>
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">One fixed fee, agreed in writing. If we can&apos;t settle your claim, you pay nothing.</p>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-3 rise rise-2">
        {PLANS.map((p) => (
          <div
            key={p.name}
            className={`flex flex-col rounded-3xl border bg-white p-7 sm:p-8 ${p.featured ? "border-ink/80 shadow-[0_12px_32px_-16px_rgba(23,25,31,0.25)]" : "border-line"}`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink">{p.name}</p>
              {p.featured && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-accent">Most chosen</span>}
            </div>
            <p className="mt-6 font-serif text-4xl tracking-tight text-ink">{p.price}</p>
            <p className="mt-1 h-5 text-xs text-muted">{p.note}</p>
            <p className="mt-4 text-sm leading-relaxed text-muted">{p.blurb}</p>
            <ul className="mt-6 flex-1 space-y-3 border-t border-line pt-6">
              {p.features.map((f) => (
                <li key={f} className="flex gap-3 text-sm text-ink-soft">
                  <Check className="mt-0.5 text-sage" /> {f}
                </li>
              ))}
            </ul>
            <ButtonLink href={p.cta.href} variant={p.featured ? "primary" : "secondary"} className="mt-8">
              {p.cta.label} <Arrow />
            </ButtonLink>
          </div>
        ))}
      </div>

      <div className="mt-20 grid gap-10 rounded-3xl border border-line bg-white/60 p-7 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="font-serif text-3xl leading-tight text-ink">Our commitment to you</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Built on transparency and outcomes — not on how many calls you have to make.</p>
          <div className="mt-8 flex gap-10">
            <div>
              <p className="font-serif text-3xl text-ink">17,500+</p>
              <p className="text-sm text-muted">claims settled</p>
            </div>
            <div>
              <p className="font-serif text-3xl text-ink">₹500 Cr+</p>
              <p className="text-sm text-muted">settled for members</p>
            </div>
          </div>
        </div>
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {PROMISES.map((p) => (
            <li key={p} className="flex gap-3 border-b border-line pb-4 text-sm text-ink">
              <Check className="mt-0.5 text-sage" /> {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4">
        <MockNote>Mockup page. Fees are quoted per case after the health check.</MockNote>
      </div>
    </Container>
  );
}
