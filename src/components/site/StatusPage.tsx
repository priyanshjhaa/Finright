import type { ReactNode } from "react";
import Link from "next/link";
import { Glow } from "./Glow";
import { Wordmark } from "./ui";

/** Full-page shell for 404 and crash screens: wordmark, soft glow, a short message and actions. */
export function StatusPage({ code, title, children, actions }: { code: string; title: ReactNode; children: ReactNode; actions: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Glow />
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8">
        <Link href="/" aria-label="Finright home"><Wordmark /></Link>
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 pb-24 sm:px-8">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{code}</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">{title}</h1>
        <div className="mt-4 text-base leading-relaxed text-ink-soft">{children}</div>
        <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
      </div>
    </main>
  );
}
