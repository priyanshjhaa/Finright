import Link from "next/link";
import { ClaimJourneyCard } from "@/components/site/ClaimJourneyCard";
import { Glow, SectionGlow } from "@/components/site/Glow";
import { Arrow, ButtonLink, Check, Container, Eyebrow, MockNote, SectionHeading } from "@/components/site/ui";

const CLAIM_TYPES = ["Final settlement", "Pension withdrawal", "Partial advance", "PF transfer", "Record corrections"];

const REJECTIONS = [
  { title: "Name mismatch", body: "Your name on the PF record differs from Aadhaar — even a missing initial is enough.", who: "You + employer" },
  { title: "Date of birth mismatch", body: "EPFO and Aadhaar hold different dates of birth for you.", who: "You + employer" },
  { title: "Bank details", body: "Account number or IFSC doesn't match, or the account isn't verified on your UAN.", who: "You" },
  { title: "Date of exit missing", body: "Your last employer never marked you as having left, so the claim can't proceed.", who: "Employer" },
  { title: "KYC incomplete", body: "Aadhaar, PAN or bank isn't linked and approved against your UAN.", who: "You + employer" },
  { title: "Multiple member IDs", body: "Old PF accounts were never merged, so service periods clash.", who: "You + employer" },
];

const STAGES = ["Rejected", "Docs pending", "Ready to refile", "Refiled", "Settled"];
const CURRENT_STAGE = 2;

const LOG = [
  { when: "Today, 11:20", what: "Bank KYC approved by employer", by: "Meera P." },
  { when: "Yesterday", what: "Cancelled-cheque copy received from member", by: "Meera P." },
  { when: "3 days ago", what: "Moved to Docs pending", by: "Meera P." },
  { when: "3 days ago", what: "Case opened — bank details mismatch, high confidence", by: "Decoder" },
];

const QUOTES = [
  { quote: "Three rejections in a year and nobody could tell me why. They named the actual problem in one call.", name: "Aditi", place: "Pune" },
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
    a: "Your first review is free. If you'd like us to take the case on, you'll know the cost before any work begins.",
  },
  {
    q: "How long does it take?",
    a: "It depends on the cause. Bank or KYC fixes can move in weeks; corrections that need your employer take longer. You'll get an honest estimate up front.",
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
        <Container className="grid items-center gap-14 pt-14 pb-20 sm:pt-20 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pt-24 lg:pb-24">
          <div className="rise">
            <Eyebrow>PF withdrawals · transfers · rejected claims</Eyebrow>
            <h1 className="mt-5 font-serif text-[2.75rem] leading-[1.04] tracking-tight text-ink sm:text-6xl lg:text-[3.6rem] xl:text-[4rem]">
              Your provident fund,
              <br />
              <em className="text-accent">finally unstuck.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Rejected claims, mismatched records, a missing exit date. Our PF experts find exactly what&apos;s holding your money
              back, fix it with you, and stay on it until it&apos;s paid.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href="/pf-check">
                Check my PF <Arrow />
              </ButtonLink>
              <ButtonLink href="#rejections" variant="secondary">
                Decode a rejection
              </ButtonLink>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {["Free first review", "Plain-language diagnosis", "One expert per case"].map((t) => (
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

      {/* What we help with */}
      <section aria-label="What we help with">
        <Container className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
          <p className="shrink-0 text-sm text-muted">We help with</p>
          <ul className="flex flex-wrap gap-2">
            {CLAIM_TYPES.map((c) => (
              <li key={c} className="rounded-full bg-white/70 px-3.5 py-1.5 text-sm text-ink-soft shadow-[0_1px_2px_rgba(23,25,31,0.05)]">
                {c}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Why claims get rejected */}
      <section id="rejections" className="relative scroll-mt-20">
        <SectionGlow className="top-1/3 right-[-8rem] h-96 w-96 bg-glow-blue/60" />
        <Container className="pt-20 pb-24">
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

      {/* Decode · Fix · Track */}
      <section id="how" className="relative scroll-mt-20">
        <SectionGlow className="top-1/4 -left-40 h-[28rem] w-[28rem] bg-glow-mint/70" />
        <SectionGlow className="bottom-0 right-0 h-80 w-80 bg-glow-blue/60" />
        <Container className="py-24">
          <SectionHeading
            eyebrow="How it works"
            title={<>Decode. Fix. <em>Track.</em></>}
            lead="Every case runs on the same three moves, and you can see each one happen."
          />
          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            <div className="flex flex-col rounded-3xl border border-line/70 bg-white/70 p-7 backdrop-blur-sm">
              <p className="font-serif text-2xl text-ink">Decode</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                We turn the remark into a named cause, with how confident we are and who has to act.
              </p>
              <div aria-hidden className="mt-auto pt-8">
                <div className="rounded-2xl border border-line bg-white p-4">
                  <p className="font-mono text-xs text-muted">“DOE not available in records”</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">Date of exit missing</span>
                    <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">Employer acts</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-col rounded-3xl border border-line/70 bg-white/70 p-7 backdrop-blur-sm">
              <p className="font-serif text-2xl text-ink">Fix</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                A short checklist of exactly what to correct and which documents it needs — nothing extra.
              </p>
              <ul aria-hidden className="mt-auto space-y-2 pt-8">
                {[
                  { t: "Employer updates exit date", done: true },
                  { t: "Member confirms on portal", done: true },
                  { t: "Refile the claim", done: false },
                ].map((s) => (
                  <li key={s.t} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm">
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full ${s.done ? "bg-sage text-white" : "border border-line"}`}>
                      {s.done && <Check className="h-3 w-3" />}
                    </span>
                    <span className={s.done ? "text-muted line-through decoration-line" : "text-ink"}>{s.t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col rounded-3xl border border-line/70 bg-white/70 p-7 backdrop-blur-sm">
              <p className="font-serif text-2xl text-ink">Track</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Your case moves through clear stages, and nothing skips ahead until it&apos;s genuinely ready.
              </p>
              <div aria-hidden className="mt-auto pt-8">
                <div className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex gap-1">
                    {STAGES.map((s, i) => (
                      <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= CURRENT_STAGE ? "bg-accent" : "bg-line"}`} />
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-ink">{STAGES[CURRENT_STAGE]}</p>
                  <p className="text-xs text-muted">Next: refile with corrected exit date</p>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Case visibility */}
      <section>
        <Container className="grid items-center gap-14 py-24 lg:grid-cols-[1fr_1.15fr]">
          <SectionHeading
            eyebrow="Visibility"
            title={<>No more wondering <em>what&apos;s happening.</em></>}
            lead="Every case keeps a running record — each document received, each stage change, and who made it. Ask us any day and you'll get a specific answer."
          />
          <div className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
              {STAGES.map((s, i) => (
                <li key={s} className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 ${
                      i === CURRENT_STAGE ? "bg-ink text-paper" : i < CURRENT_STAGE ? "bg-accent-soft text-accent" : "border border-line text-muted"
                    }`}
                  >
                    {s}
                  </span>
                  {i < STAGES.length - 1 && <span aria-hidden className="h-px w-3 bg-line" />}
                </li>
              ))}
            </ol>
            <ul className="mt-7 divide-y divide-line border-t border-line">
              {LOG.map((l) => (
                <li key={l.what} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5 text-sm">
                  <span className="text-muted">{l.when}</span>
                  <span>
                    <span className="text-ink">{l.what}</span>
                    <span className="block text-xs text-muted">{l.by}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* Voices */}
      <section className="relative">
        <SectionGlow className="top-0 left-1/3 h-72 w-[32rem] bg-glow-peach/60" />
        <Container className="py-24">
          <div className="grid gap-10 md:grid-cols-3">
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
            <MockNote>Illustrative quotes for this design demo.</MockNote>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section>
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
            <Glow tone="ink" />
            <h2 className="relative font-serif text-3xl leading-tight text-paper sm:text-5xl">
              Your money has waited <em>long enough.</em>
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-base text-paper/70">
              Start with a free look at your PF record. A few minutes, no documents, no obligation.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/pf-check"
                className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white"
              >
                Check my PF <Arrow />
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
