"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/analyse", label: "Decode", match: (p: string) => p.startsWith("/analyse") },
  { href: "/cases", label: "Cases", match: (p: string) => p === "/cases" || /^\/cases\/[0-9a-f-]{36}/.test(p) },
  { href: "/cases/board", label: "Board", match: (p: string) => p.startsWith("/cases/board") },
  { href: "/dashboard", label: "Dashboard", match: (p: string) => p.startsWith("/dashboard") },
  { href: "/knowledge-base", label: "Knowledge base", match: (p: string) => p.startsWith("/knowledge-base") },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Console">
      {NAV.map((n) => {
        const active = n.match(path);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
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
