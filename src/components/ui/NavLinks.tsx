"use client";

import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { casesQuery, dashboardQuery, feedbackQuery, signoffsQuery } from "@/lib/client/queries";

const NAV = [
  { href: "/analyse", label: "Decode", match: (p: string) => p.startsWith("/analyse") },
  { href: "/cases", label: "Cases", match: (p: string) => p === "/cases" || /^\/cases\/[0-9a-f-]{36}/.test(p) },
  { href: "/cases/board", label: "Board", match: (p: string) => p.startsWith("/cases/board") },
  { href: "/dashboard", label: "Dashboard", match: (p: string) => p.startsWith("/dashboard") },
  { href: "/feedback", label: "Feedback", match: (p: string) => p.startsWith("/feedback") },
  { href: "/knowledge-base", label: "Knowledge base", match: (p: string) => p.startsWith("/knowledge-base") },
];

/** What each tab loads first: fetched on hover/focus so the page has data the moment it opens. */
const WARM: Record<string, (qc: QueryClient) => void> = {
  "/cases": (qc) => qc.prefetchQuery(casesQuery("")),
  "/cases/board": (qc) => qc.prefetchQuery(casesQuery("")),
  "/dashboard": (qc) => qc.prefetchQuery(dashboardQuery()),
  "/feedback": (qc) => qc.prefetchQuery(feedbackQuery(true)),
  "/knowledge-base": (qc) => qc.prefetchQuery(signoffsQuery()),
};

export function NavLinks() {
  const qc = useQueryClient();
  const path = usePathname();
  const navRef = useRef<HTMLElement>(null);
  // On narrow screens the nav scrolls sideways: keep the current tab in view.
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && el && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2 });
    }
  }, [path]);
  return (
    <nav ref={navRef} className="relative -mx-1 flex gap-1 overflow-x-auto px-1 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Console">
      {NAV.map((n) => {
        const active = n.match(path);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            onMouseEnter={() => WARM[n.href]?.(qc)}
            onFocus={() => WARM[n.href]?.(qc)}
            onTouchStart={() => WARM[n.href]?.(qc)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors ${
              active ? "bg-white text-ink shadow-[0_1px_2px_rgba(23,25,31,0.08)]" : "text-muted hover:text-ink"
            }`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
