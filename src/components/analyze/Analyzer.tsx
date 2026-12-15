"use client";

import { useRef, useState } from "react";
import type { ClassifyResult } from "@/lib/classifier/types";
import { MAX_INPUT_CHARS } from "@/lib/classifier/types";
import type { Reason } from "@/lib/kb/schema";
import type { Sample } from "@/lib/samples";
import { ResultView } from "./ResultView";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; result: ClassifyResult; text: string }
  | { kind: "error"; message: string };

export function Analyzer({ reasons, samples, aiProvider }: { reasons: Reason[]; samples: Sample[]; aiProvider: string | null }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const reqId = useRef(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  async function analyze(input: string) {
    const id = ++reqId.current;
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/classify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: input }),
      });
      const data = await res.json().catch(() => null);
      if (id !== reqId.current) return; // a newer request superseded this one
      if (!res.ok || !data || data.error) {
        setState({ kind: "error", message: data?.error ?? "Something went wrong while analysing. Please try again." });
        return;
      }
      setState({ kind: "done", result: data as ClassifyResult, text: input });
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      if (id !== reqId.current) return;
      setState({ kind: "error", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  const over = text.length > MAX_INPUT_CHARS;
  const canSubmit = text.trim().length > 0 && state.kind !== "loading";

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <label htmlFor="rejection" className="font-medium text-slate-900">
            Paste the EPFO rejection remark
          </label>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              aiProvider ? "bg-violet-50 text-violet-800" : "bg-slate-100 text-slate-700"
            }`}
            title={aiProvider ? "Rules first; AI is only used when rules are unsure" : "No API key configured: deterministic rules only"}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${aiProvider ? "bg-violet-500" : "bg-slate-500"}`} />
            {aiProvider ? `Rules + AI fallback (${aiProvider})` : "Rules-only mode"}
          </span>
        </div>

        <textarea
          id="rejection"
          value={text}
          onChange={(e) => { setText(e.target.value); setActiveSample(null); }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) analyze(text);
          }}
          rows={6}
          placeholder="e.g. Remarks: Date of exit not updated. Member name mismatch with Aadhaar."
          className={`w-full rounded-lg border px-3 py-2 text-sm font-mono leading-relaxed focus:outline-none focus:ring-2 ${
            over ? "border-rose-400 focus:ring-rose-400" : "border-slate-300 focus:ring-emerald-500"
          }`}
          aria-describedby="char-count"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p id="char-count" className={`text-xs ${over ? "text-rose-700 font-medium" : "text-slate-500"}`}>
            {text.length.toLocaleString("en-IN")} / {MAX_INPUT_CHARS.toLocaleString("en-IN")} characters
            <span className="hidden sm:inline text-slate-400"> · ⌘/Ctrl + Enter to analyse</span>
          </p>
          <div className="flex gap-2">
            {text && (
              <button
                onClick={() => { setText(""); setState({ kind: "idle" }); setActiveSample(null); }}
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => analyze(text)}
              disabled={!canSubmit}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {state.kind === "loading" ? "Analysing…" : "Analyse"}
            </button>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="text-xs font-medium text-slate-500 mb-2">Try a sample</p>
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s.id}
                onClick={() => { setText(s.text); setActiveSample(s.id); analyze(s.text); }}
                title={s.hint}
                aria-pressed={activeSample === s.id}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  activeSample === s.id
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div ref={resultsRef} className="scroll-mt-4" aria-live="polite">
        {state.kind === "idle" && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-sm text-slate-500">
            Results appear here: likely cause(s), confidence, step-by-step fix, documents, and who must act.
          </div>
        )}
        {state.kind === "loading" && <LoadingSkeleton />}
        {state.kind === "error" && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <button onClick={() => analyze(text)} className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium ring-1 ring-rose-300 hover:bg-rose-100">
              Retry
            </button>
          </div>
        )}
        {state.kind === "done" && (
          <ResultView
            result={state.result}
            analysedText={state.text}
            reasons={reasons}
            onTruncate={() => {
              const cut = text.slice(0, MAX_INPUT_CHARS);
              setText(cut);
              analyze(cut);
            }}
          />
        )}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-label="Analysing">
      <div className="h-14 rounded-xl bg-slate-200/70" />
      <div className="h-48 rounded-xl bg-slate-200/70" />
      <div className="h-32 rounded-xl bg-slate-200/50" />
    </div>
  );
}
