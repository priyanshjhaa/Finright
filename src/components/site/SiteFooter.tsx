import Link from "next/link";
import { Container, Wordmark } from "./ui";

const COLUMNS = [
  {
    title: "For members",
    links: [
      { href: "/pf-check", label: "Check my PF" },
      { href: "/#rejections", label: "Why claims get rejected" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "For PF experts",
    links: [
      { href: "/analyse", label: "Rejection decoder" },
      { href: "/cases/board", label: "Case board" },
      { href: "/knowledge-base", label: "Knowledge base" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 -z-10 h-80 w-[48rem] -translate-x-1/2 rounded-full bg-glow-blue/50 blur-[110px]" />
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Wordmark />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            PF withdrawals, transfers and rejected claims — diagnosed clearly and followed through.
          </p>
          <p className="mt-4 text-sm text-muted">Mumbai, India</p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-medium text-ink">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-muted transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <div>
        <Container className="flex flex-col gap-2 pt-2 pb-8 text-xs leading-relaxed text-muted sm:flex-row sm:justify-between">
          <p>Finright is a private firm and is not affiliated with EPFO or the Government of India.</p>
          <p>Design demo — case examples and reviews shown are illustrative.</p>
        </Container>
      </div>
    </footer>
  );
}
