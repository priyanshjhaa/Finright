import Link from "next/link";
import { Container, Wordmark } from "./ui";

const COLUMNS = [
  {
    title: "For members",
    links: [
      { href: "/pf-report", label: "Free PF health check" },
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
    <footer className="mt-24 border-t border-line bg-paper-deep/60">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Wordmark />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            PF withdrawals and transfers, handled end to end by people who do nothing else.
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
      <div className="border-t border-line">
        <Container className="flex flex-col gap-2 py-6 text-xs leading-relaxed text-muted sm:flex-row sm:justify-between">
          <p>Finright is a private firm and is not affiliated with EPFO or the Government of India.</p>
          <p>Design demo — case examples and reviews shown are illustrative.</p>
        </Container>
      </div>
    </footer>
  );
}
