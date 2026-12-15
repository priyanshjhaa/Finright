import Link from "next/link";
import { ClaimJourneyCard } from "@/components/site/ClaimJourneyCard";
import { FlowLines } from "@/components/site/FlowLines";
import { Arrow, ButtonLink, Check, Container, Eyebrow, MockNote, SectionHeading } from "@/components/site/ui";

const STATS = [
  { value: "17,500+", label: "claims settled" },
  { value: "₹500 Cr+", label: "released to members" },
  { value: "4.9", label: "average rating on Google" },
  { value: "100%", label: "fee back if we can't resolve it" },
];

const REJECTIONS = [
  { title: "Name mismatch", body: "Your name on the PF record differs from Aadhaar — even a missing initial is enough.", who: "You + employer" },
  { title: "Date of birth mismatch", body: "EPFO and Aadhaar hold different dates of birth for you.", who: "You + employer" },
  { title: "Bank details", body: "Account number or IFSC doesn't match, or the account isn't verified on your UAN.", who: "You" },
  { title: "Date of exit missing", body: "Your last employer never marked you as having left, so the claim can't proceed.", who: "Employer" },
  { title: "KYC incomplete", body: "Aadhaar, PAN or bank isn't linked and approved against your UAN.", who: "You + employer" },
  { title: "Multiple member IDs", body: "Old PF accounts were never merged, so service periods clash.", who: "You + employer" },
];

const STEPS = [
  { title: "A free first call", body: "Tell us what happened. We ask the right questions — no commitment, no jargon." },
  { title: "A full PF health check", body: "We read your entire PF history and flag every issue, not just the one in the remark." },
  { title: "A plan in writing", body: "What's wrong, what fixes it, who does what, and one fixed fee — before anything starts." },
  { title: "We do the legwork", body: "Forms, employer follow-ups and EPFO grievances, handled by your dedicated expert." },
  { title: "Money in your account", body: "We stay on it until the claim settles. If it doesn't, your fee comes back." },
];

const REASONS = [
  {
    title: "One expert, start to finish",
    body: "The person who diagnoses your case is the one who closes it. You never explain your story twice.",
  },
  {
    title: "A fixed fee, said upfront",
    body: "You see the full price before we begin. Nothing gets added halfway through.",
  },
  {
    title: "Built for the hard cases",
    body: "Merged IDs, closed employers, exempted trusts, decade-old records — the cases others turn away.",
  },
];

const QUOTES = [
  { quote: "Three rejections in a year and nobody could tell me why. Finright found the real problem in one call.", name: "Aditi", place: "Pune" },
  { quote: "My old company had shut down. I'd given up on that money. It landed in my account five weeks later.", name: "Rahul", place: "Bengaluru" },
  { quote: "What I liked most was being told exactly what I could do myself, and what they'd handle.", name: "Farhan", place: "Hyderabad" },
];

const FAQ = [
  {
    q: "Is Finright part of EPFO?",
    a: "No. We're a private firm. We help you prepare, correct and follow up on claims through the official EPFO channels — we never replace them.",
  },
  {
    q: "What does it cost?",
    a: "The health check is free. If you'd like us to take the case on, you get one fixed fee in writing before we start — refunded if we can't resolve your claim.",
  },
  {
    q: "How long does it take?",
    a: "It depends on the cause. Bank or KYC fixes can move in weeks; corrections that need your employer take longer. Your plan includes an honest estimate.",
  },
  {
    q: "My company has shut down. Can you still help?",
    a: "Often, yes. The route depends on who can still sign for the establishment and whether it ran its own PF trust. We'll tell you on the first call.",
  },
  {
    q: "Can I fix it myself?",
    a: "Sometimes — and if your case is one of those, we'll say so and show you how.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative">
        <Container className="grid items-center gap-14 pt-14 pb-20 sm:pt-20 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pt-24 lg:pb-28">
          <div className="rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-xs text-ink-soft">
              <span aria-hidden className="text-clay">★</span> 4.9 on Google
              <span aria-hidden className="h-3 w-px bg-line" /> India&apos;s first PF-focused startup
            </p>
            <h1 className="mt-6 font-serif text-[2.75rem] leading-[1.04] tracking-tight text-ink sm:text-6xl lg:text-[3.6rem] xl:text-[4rem]">
              Your provident fund,
              <br />
              <em className="text-accent">finally unstuck.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Rejected claims, mismatched records, a missing exit date. Our PF experts find exactly what&apos;s holding your money
              back, fix it with you, and stay on it until it&apos;s paid.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href="/pf-report">
                Get a free PF check <Arrow />
              </ButtonLink>
              <ButtonLink href="#rejections" variant="secondary">
                Decode a rejection
              </ButtonLink>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {["No upfront fee", "Fixed price, in writing", "Money back if unresolved"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="text-sage" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rise rise-3 mx-auto w-full max-w-md lg:max-w-none">
            <ClaimJourneyCard />
          </div>
        </Container>
      </section>

      {/* Stats */}
      <section aria-label="Finright in numbers" className="border-y border-line bg-white/60">
        <Container className="grid grid-cols-2 lg:grid-cols-4">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className={`py-8 lg:py-10 ${i % 2 === 1 ? "pl-6 border-l border-line" : ""} ${i >= 2 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:pl-6 lg:border-l" : ""}`}
            >
              <p className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </div>
          ))}
        </Container>
        <Container className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line py-5 text-sm text-muted">
          <span className="w-full sm:w-auto">Trusted by people working at</span>
          {["Google", "Microsoft", "Amazon", "Deloitte", "Accenture"].map((c) => (
            <span key={c} className="font-serif text-base text-ink-soft">{c}</span>
          ))}
        </Container>
      </section>

      {/* Why claims get rejected */}
      <section id="rejections" className="scroll-mt-20">
        <Container className="py-24">
          <SectionHeading
            eyebrow="Why claims get rejected"
            title={<>Most rejections come down to <em>a handful of reasons.</em></>}
            lead="EPFO's rejection remarks are short and often cryptic. Behind them is usually one of these — and each one has a known fix."
          />
          <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {REJECTIONS.map((r) => (
              <div key={r.title} className="bg-paper p-6 sm:p-7">
                <h3 className="font-serif text-xl text-ink">{r.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{r.body}</p>
                <p className="mt-4 text-xs text-muted">
                  Who fixes it · <span className="text-ink-soft">{r.who}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Decoder teaser */}
          <div className="mt-8 grid items-center gap-8 rounded-3xl border border-line bg-white p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <Eyebrow>Rejection decoder</Eyebrow>
              <h3 className="mt-3 font-serif text-2xl leading-snug text-ink sm:text-3xl">
                Paste your rejection remark. See what it actually means.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Our experts use it to read EPFO remarks in English, Hindi or Hinglish — the likely cause, how sure we are, the
                fix, the documents, and who has to act.
              </p>
              <ButtonLink href="/analyse" variant="secondary" className="mt-6">
                Try the decoder <Arrow />
              </ButtonLink>
            </div>
            <div aria-hidden className="rounded-2xl border border-line bg-paper p-5 text-sm">
              <p className="text-xs text-muted">EPFO remark</p>
              <p className="mt-2 font-mono text-[13px] leading-relaxed text-ink-soft">
                Claim rejected — bank account number as per cheque/passbook not matching with KYC. IFSC invalid.
              </p>
              <div className="mt-5 border-t border-line pt-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-ink">Bank details mismatch</p>
                  <span className="rounded-full bg-sage-soft px-2 py-0.5 text-xs text-sage">High confidence</span>
                </div>
                <ol className="mt-3 space-y-1.5 text-muted">
                  <li>1. Check the bank account and IFSC seeded on your UAN</li>
                  <li>2. Update and verify the bank KYC on the member portal</li>
                  <li>3. Refile once the employer approves</li>
                </ol>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y border-line bg-white/60">
        <Container className="py-24">
          <SectionHeading
            eyebrow="How it works"
            title={<>From stuck to settled, <em>in five steps.</em></>}
            lead="No endless follow-ups on your side. You'll always know where your case stands and what happens next."
          />
          <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative lg:pr-2">
                <span className="font-serif text-sm text-muted tabular-nums">0{i + 1}</span>
                <div className="mt-3 h-px w-full bg-line" />
                <h3 className="mt-5 text-base font-medium text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Why Finright */}
      <section>
        <Container className="py-24">
          <SectionHeading eyebrow="Why Finright" title={<>PF is all we do. <em>That&apos;s the point.</em></>} />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {REASONS.map((r) => (
              <div key={r.title} className="rounded-3xl border border-line bg-white p-7">
                <h3 className="font-serif text-xl text-ink">{r.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{r.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 grid gap-10 md:grid-cols-3">
            {QUOTES.map((q) => (
              <figure key={q.name}>
                <blockquote className="font-serif text-xl leading-snug text-ink">&ldquo;{q.quote}&rdquo;</blockquote>
                <figcaption className="mt-4 text-sm text-muted">
                  {q.name} · {q.place}
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-6">
            <MockNote>Illustrative reviews for this design demo.</MockNote>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section className="border-t border-line">
        <Container className="grid gap-12 py-24 lg:grid-cols-[1fr_1.6fr]">
          <SectionHeading eyebrow="Questions" title={<>Good to know <em>before you call.</em></>} />
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-6 text-base text-ink">
                  {f.q}
                  <span aria-hidden className="text-xl leading-none text-muted transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl pr-8 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* Closing CTA */}
      <section>
        <Container>
          <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-16 text-center sm:px-12 sm:py-20">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(236,238,246,0.12),transparent_60%)]" />
            <FlowLines tone="light" className="absolute inset-0 h-full w-full" />
            <h2 className="relative font-serif text-3xl leading-tight text-paper sm:text-5xl">
              Your money has waited <em>long enough.</em>
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-base text-paper/70">
              Start with a free PF health check. Five minutes, no documents, no obligation.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/pf-report"
                className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white"
              >
                Get a free PF check <Arrow />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center rounded-full border border-paper/25 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:border-paper/50"
              >
                Talk to an expert
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
