"use client";

import Link from "next/link";
import { useState } from "react";
import type { ClassifyResult, Confidence } from "@/lib/classifier/types";
import { Arrow } from "./ui";

export type TeaserReason = { id: string; displayName: string; summary: string; who: string; steps: string[] };

const EXAMPLE =
  "Remarks: Invalid Bank Account Number. Kindly update your bank account details through self mode or employer. IFSC code invalid (branch merged).";
const MAX = 2000;

const CONF: Record<Confidence, { label: string; cls: string }> = {
  high: { label: "High confidence", cls: "bg-sage-soft text-sage" },
  medium: { label: "Medium confidence", cls: "bg-accent-soft text-accent" },
  low: { label: "Low confidence", cls: "bg-clay-soft text-clay" },
};

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; result: ClassifyResult }
  | { kind: "error"; message: string };

/** Live mini-decoder on the homepage, backed by the same classifier the experts use. */
export function DecoderTeaser({ reasons }: { reasons: TeaserReason[] }) {
  const [text, setText] = useState(EXAMPLE);
  const [state, setState] = useState<State>({ kind: "idle" });
  const byId = new Map(reasons.map((r) => [r.id, r]));

  async function decode() {
    setState({ kind: "busy" });
    try {
      const res = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
      setState({ kind: "done", result: data as ClassifyResult });
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "Something went wrong. Please try again." });
    }
  }

  const result = state.kind === "done" ? state.result : null;
  const found = result?.reasons.filter((r) => r.id !== "UNSPECIFIED_REMARK" && byId.has(r.id)) ?? [];
  const leads = found.length ? [] : (result?.possibleReasons.filter((r) => byId.has(r.id)) ?? []);

  return (
    <div className="rounded-2xl border border-line bg-paper p-5 text-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) decode();
        }}
      >
        <label htmlFor="teaser-remark" className="text-xs text-muted">
          EPFO remark
        </label>
        <textarea
          id="teaser-remark"
          value={text}
          maxLength={MAX}
          rows={3}
          onChange={(e) => {
            setText(e.target.value);
            if (state.kind !== "busy") setState({ kind: "idle" });
          }}
          className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 font-mono text-[13px] leading-relaxed text-ink-soft focus:border-accent/50 focus:outline-none focus:ring-4 focus:ring-accent-soft"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-muted">Personal numbers are masked before analysis.</p>
          <button
            type="submit"
            disabled={!text.trim() || state.kind === "busy"}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink-soft disabled:opacity-50"
          >
            {state.kind === "busy" ? "Decoding…" : "Decode"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-5 border-t border-line pt-4 empty:hidden">
        {state.kind === "idle" && <p className="text-muted">Edit the remark or paste your own, then press Decode.</p>}
        {state.kind === "error" && <p className="text-clay">{state.message}</p>}
        {result && result.status === "invalid_input" && <p className="text-clay">{result.inputIssue?.message}</p>}
        {leads.length > 0 && (
          <div>
            <p className="text-ink-soft">Not enough to be sure. Possible leads, for an expert to confirm:</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {leads.slice(0, 3).map((d) => (
                <li key={d.id} className="rounded-full border border-line bg-white px-2.5 py-0.5 text-xs text-ink-soft">
                  {byId.get(d.id)!.displayName}
                </li>
              ))}
            </ul>
          </div>
        )}
        {result && result.status !== "invalid_input" && found.length === 0 && leads.length === 0 && (
          <p className="text-ink-soft">
            We couldn&apos;t match this to a known reason. That usually means it needs an expert to read your full record.
          </p>
        )}
        {found.length > 0 && (
          <div className="space-y-5">
            {found.slice(0, 2).map((d) => {
              const r = byId.get(d.id)!;
              return (
                <div key={d.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-ink">{r.displayName}</p>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${CONF[d.confidence].cls}`}>{CONF[d.confidence].label}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">Who fixes it · {r.who}</p>
                  <ol className="mt-3 space-y-1.5 text-muted">
                    {r.steps.map((s, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="tabular-nums text-ink-soft">{i + 1}.</span> <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
            {found.length > 2 && <p className="text-xs text-muted">+{found.length - 2} more reason(s) found.</p>}
            <Link href="/analyse" className="inline-flex items-center gap-1.5 text-sm text-accent underline-offset-4 hover:underline">
              See the full fix, documents and sources <Arrow />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
