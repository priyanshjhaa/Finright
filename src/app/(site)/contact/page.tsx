import type { Metadata } from "next";
import { ContactForm } from "@/components/site/ContactForm";
import { Container, Eyebrow } from "@/components/site/ui";

export const metadata: Metadata = { title: "Contact" };

const WAYS = [
  { title: "Callback", body: "Leave your number and an expert calls you, usually the same working day." },
  { title: "Office", body: "Mumbai, Maharashtra. Visits by appointment." },
  { title: "Hours", body: "Monday to Saturday, 10 am – 7 pm IST." },
];

export default function ContactPage() {
  return (
    <Container className="pt-14 sm:pt-20">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div className="rise">
          <Eyebrow>Contact</Eyebrow>
          <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink sm:text-5xl">
            Talk to a PF expert, <em>not a script.</em>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Tell us what happened with your claim. The first conversation is free, and you&apos;ll leave it knowing what to do next.
          </p>
          <dl className="mt-10 divide-y divide-line border-y border-line">
            {WAYS.map((w) => (
              <div key={w.title} className="grid grid-cols-[6rem_1fr] gap-4 py-4">
                <dt className="text-sm font-medium text-ink">{w.title}</dt>
                <dd className="text-sm text-muted">{w.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rise rise-2">
          <ContactForm />
        </div>
      </div>
    </Container>
  );
}
