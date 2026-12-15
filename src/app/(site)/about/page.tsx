import type { Metadata } from "next";
import { SectionGlow } from "@/components/site/Glow";
import { Arrow, ButtonLink, Container, Eyebrow, MockNote } from "@/components/site/ui";

export const metadata: Metadata = { title: "About" };

const VALUES = [
  { title: "Say what's actually wrong", body: "A vague answer costs people months. We name the cause, how sure we are, and what it takes to fix." },
  { title: "Tell people what they can do alone", body: "If a case doesn't need us, we say so. Trust is worth more than one fee." },
  { title: "Never let a case go quiet", body: "Every case has an owner, a stage and a next step — and the member always knows all three." },
];

export default function AboutPage() {
  return (
    <>
      <Container className="pt-14 sm:pt-20">
        <div className="max-w-3xl rise">
          <Eyebrow>About Finright</Eyebrow>
          <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink sm:text-[3.5rem]">
            Getting your own money back <em>shouldn&apos;t take a year of follow-ups.</em>
          </h1>
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1fr] rise rise-2">
          <p className="text-lg leading-relaxed text-ink-soft">
            Millions of people have provident fund savings they can&apos;t reach — held up by a spelling difference, an exit date
            nobody entered, or an old account that was never merged. The money is theirs. The paperwork is the problem.
          </p>
          <p className="text-base leading-relaxed text-muted">
            Finright started in Mumbai to solve exactly that. We&apos;re a team of PF specialists who read EPFO records all day,
            know which fixes work, and handle the employer and EPFO follow-ups so members don&apos;t have to. Every case is owned by
            one expert, priced upfront, and tracked until the money lands.
          </p>
        </div>
      </Container>

      <section className="relative mt-24">
        <SectionGlow className="top-0 left-1/4 h-80 w-[36rem] bg-glow-mint/70" />
        <Container className="grid gap-10 py-20 md:grid-cols-3">
          {VALUES.map((v, i) => (
            <div key={v.title}>
              <span className="font-serif text-sm text-muted">0{i + 1}</span>
              <h2 className="mt-3 font-serif text-2xl leading-snug text-ink">{v.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{v.body}</p>
            </div>
          ))}
        </Container>
      </section>

      <Container className="pt-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-white p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-serif text-3xl text-ink">See where your PF stands.</h2>
            <p className="mt-2 text-sm text-muted">A free review of your record is the quickest way to find out.</p>
          </div>
          <ButtonLink href="/pf-check">
            Check my PF <Arrow />
          </ButtonLink>
        </div>
        <div className="mt-4">
          <MockNote>Mockup page written for this design demo.</MockNote>
        </div>
      </Container>
    </>
  );
}
