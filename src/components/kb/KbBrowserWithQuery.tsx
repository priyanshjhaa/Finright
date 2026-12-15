"use client";

import { useSearchParams } from "next/navigation";
import type { Reason, Source } from "@/lib/kb/schema";
import { KbBrowser } from "./KbBrowser";

/** Reads ?q= on the client so the page itself can stay statically prerendered. */
export function KbBrowserWithQuery(props: { reasons: Reason[]; sources: Source[] }) {
  const q = useSearchParams().get("q")?.slice(0, 100) ?? "";
  return <KbBrowser key={q} {...props} initialQuery={q} />;
}
