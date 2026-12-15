"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/analyse", label: "Analyse", match: (p: string) => p.startsWith("/analyse") },
  { href: "/cases", label: "Cases", match: (p: string) => p === "/cases" || /^\/cases\/[0-9a-f-]{36}/.test(p) },
  { href: "/cases/board", label: "Board", match: (p: string) => p.startsWith("/cases/board") },
  { href: "/dashboard", label: "Dashboard", match: (p: string) => p.startsWith("/dashboard") },
  { href: "/knowledge-base", label: "Knowledge base", match: (p: string) => p.startsWith("/knowledge-base") },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto text-sm -mx-1 px-1" aria-label="Main">
      {NAV.map((n) => {
        const active = n.match(path);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-md px-2.5 py-1.5 ${active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
