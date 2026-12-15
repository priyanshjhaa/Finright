import type { Metadata } from "next";
import { PfCheck } from "@/components/site/PfCheck";
import { Container, Eyebrow } from "@/components/site/ui";

export const metadata: Metadata = { title: "Free PF health check" };

export default function PfReportPage() {
  return (
    <Container className="pt-14 pb-8 sm:pt-20">
      <div className="max-w-2xl rise">
        <Eyebrow>Free PF health check</Eyebrow>
        <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink sm:text-5xl">
          Know what&apos;s wrong <em>before</em> EPFO tells you.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          Most rejections are predictable. We check your record for the mismatches and gaps that usually cause them — so you
          fix them once, and file once.
        </p>
      </div>
      <div className="mt-12 rise rise-2">
        <PfCheck />
      </div>
    </Container>
  );
}
