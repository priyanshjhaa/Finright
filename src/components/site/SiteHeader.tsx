"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ButtonLink, Container, Wordmark } from "./ui";

const NAV = [
  { href: "/pf-report", label: "PF health check" },
  { href: "/#how", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <Container className="flex h-16 items-center gap-8">
        <Link href="/" aria-label="Finright home" onClick={() => setOpen(false)}>
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
          {NAV.map((n) => {
            const active = n.href === path;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {n.label}
                {active && <span className="mx-auto mt-0.5 block h-px w-4 bg-ink" />}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Link href="/analyse" className="rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-ink">
            Expert console
          </Link>
          <ButtonLink href="/pf-report">Free PF check</ButtonLink>
        </div>

        <button
          type="button"
          className="ml-auto -mr-2 rounded-full p-2 text-ink md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            {open ? <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" /> : <path d="M3 7h14M3 13h14" strokeLinecap="round" />}
          </svg>
        </button>
      </Container>

      {open && (
        <div id="mobile-nav" className="border-t border-line/70 md:hidden">
          <Container className="flex flex-col py-3">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-2.5 text-base text-ink">
                {n.label}
              </Link>
            ))}
            <Link href="/analyse" onClick={() => setOpen(false)} className="py-2.5 text-base text-muted">
              Expert console
            </Link>
            <ButtonLink href="/pf-report" onClick={() => setOpen(false)} className="mt-3 mb-1">
              Free PF check
            </ButtonLink>
          </Container>
        </div>
      )}
    </header>
  );
}
