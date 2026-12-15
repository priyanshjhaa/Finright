import type { Metadata } from "next";
import { Arrow, ButtonLink, Check, Container, Eyebrow, MockNote } from "@/components/site/ui";

export const metadata: Metadata = { title: "Pricing" };

const PLANS = [
  {
    name: "First review",
    price: "Free",
    blurb: "A look at your PF record and a plain answer on what's wrong.",
    features: ["Record checked for common blockers", "Each issue named, with who has to act", "A short call to talk it through"],
    cta: { href: "/pf-check", label: "Check my PF" },
  },
  {
    name: "Single fix",
    price: "Quoted",
    note: "For one clear issue",
    blurb: "When one thing stands between you and your claim.",
    features: ["Bank or KYC corrections", "Exit-date follow-up with employer", "Refiling once it's fixed", "Updates at every stage"],
    cta: { href: "/contact", label: "Get a quote" },
    featured: true,
  },
  {
    name: "Full case",
    price: "Quoted",
    note: "For tangled histories",
    blurb: "Several issues, several employers, or years of history.",
    features: ["Merging old member IDs", "Closed or unresponsive employers", "Exempted PF trusts", "Nominee and family claims"],
    cta: { href: "/contact", label: "Tell us about it" },
  },
];

const QUOTE_STEPS = [
  { title: "We review", body: "We go through your record and the rejection remark, if you have one." },
  { title: "You get it in writing", body: "What needs doing, roughly how long it takes, and what it costs." },
  { title: "You decide", body: "Nothing starts until you say yes. Fix it yourself if that's the better route." },
];

export default function PricingPage() {
  return (
    <Container className="pt-14 sm:pt-20">
      <div className="mx-auto max-w-2xl text-center rise">
        <Eyebrow>Pricing</Eyebrow>
        <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink sm:text-5xl">
          Know the cost <em>before we start.</em>
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          Every case is different, so we quote per case — after we&apos;ve looked, never before.
        </p>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-3 rise rise-2">
        {PLANS.map((p) => (
          <div
            key={p.name}
            className={`flex flex-col rounded-3xl border bg-white p-7 sm:p-8 ${p.featured ? "border-ink/80 shadow-[0_12px_32px_-16px_rgba(23,25,31,0.25)]" : "border-line"}`}
          >
            <p className="text-sm font-medium text-ink">{p.name}</p>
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

      <div className="mt-20 rounded-3xl border border-line bg-white/60 p-7 sm:p-10">
        <h2 className="font-serif text-3xl leading-tight text-ink">How a quote works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {QUOTE_STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="font-serif text-sm text-muted">0{i + 1}</span>
              <p className="mt-2 font-medium text-ink">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-4">
        <MockNote>Mockup page. Plans and fees to be confirmed by Finright.</MockNote>
      </div>
    </Container>
  );
}
