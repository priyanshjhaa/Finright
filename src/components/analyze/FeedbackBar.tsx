"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useActingAs } from "@/components/ui/ActingAs";
import { api, ApiError } from "@/lib/client/api";
import type { ClassifyResult } from "@/lib/classifier/types";
import { VERDICT_LABEL, type Verdict } from "@/lib/feedback/verdict";
import type { Reason } from "@/lib/kb/schema";

type State =
  | { kind: "ask" }
  | { kind: "pick" }
  | { kind: "saving" }
  | { kind: "saved"; verdict: Verdict; correct: string[] }
  | { kind: "error"; message: string; back: "ask" | "pick" };

/** "Was this right?" Saves the expert's verdict so real remarks become test data and new matching phrases. */
export function FeedbackBar({ result, reasons }: { result: ClassifyResult; reasons: Reason[] }) {
  const { actorId } = useActingAs();
  const qc = useQueryClient();
  const predicted = result.reasons.map((r) => r.id);
  const identified = result.status === "identified";
  const [state, setState] = useState<State>({ kind: "ask" });
  const [picked, setPicked] = useState<string[]>(identified ? predicted : []);
  const [note, setNote] = useState("");
  const name = (id: string) => reasons.find((r) => r.id === id)?.displayName ?? id;

  async function save(correct: string[], from: "ask" | "pick") {
    if (!actorId) return;
    setState({ kind: "saving" });
    try {
      const r = await api<{ verdict: Verdict }>("/api/feedback", {
        method: "POST",
        json: {
          remarkText: result.maskedText,
          predictedStatus: result.status,
          method: result.method,
          predicted: result.reasons.map((x) => ({ id: x.id, confidence: x.confidence, source: x.source })),
          correctReasonIds: correct,
          note: note.trim() || undefined,
          actorId,
        },
      });
      qc.invalidateQueries({ queryKey: ["feedback"] });
      setState({ kind: "saved", verdict: r.verdict, correct });
    } catch (e) {
      setState({ kind: "error", message: e instanceof ApiError ? e.message : "Couldn't save. Please try again.", back: from });
    }
  }

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const pill = "rounded-full px-4 py-1.5 text-sm font-medium transition-colors disabled:opacity-50";

  return (
    <section aria-label="Feedback on this result" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      {state.kind === "saved" ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <span className="text-emerald-700" aria-hidden>✓</span>
          <p className="text-slate-700">
            Thanks, saved for review.{" "}
            <span className="text-slate-500">
              {state.correct.length ? `Right answer: ${state.correct.map(name).join(", ")}.` : "Marked as not a known reason."}{" "}
              Decoder: {VERDICT_LABEL[state.verdict].toLowerCase()}.
            </span>
          </p>
          <span className="ml-auto flex gap-3">
            <button onClick={() => setState({ kind: "pick" })} className="text-slate-500 hover:text-slate-800 hover:underline">Change answer</button>
            <Link href="/feedback" className="text-indigo-700 hover:underline">All feedback →</Link>
          </span>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="mr-auto">
              <p className="font-medium text-slate-800">{identified ? "Was this right?" : "Do you know the right reason?"}</p>
              <p className="text-xs text-slate-500">Your answer is saved with the masked remark and used to improve the decoder.</p>
            </div>
            {!actorId ? (
              <p className="text-xs text-amber-800">Pick who you&apos;re acting as (top right) to answer.</p>
            ) : state.kind !== "pick" ? (
              <div className="flex gap-2">
                {identified ? (
                  <>
                    <button disabled={state.kind === "saving"} onClick={() => save(predicted, "ask")} className={`${pill} bg-slate-900 text-white hover:bg-slate-700`}>
                      Yes
                    </button>
                    <button disabled={state.kind === "saving"} onClick={() => setState({ kind: "pick" })} className={`${pill} border border-slate-300 text-slate-700 hover:border-slate-400`}>
                      No
                    </button>
                  </>
                ) : (
                  <>
                    <button disabled={state.kind === "saving"} onClick={() => setState({ kind: "pick" })} className={`${pill} bg-slate-900 text-white hover:bg-slate-700`}>
                      Pick the reason
                    </button>
                    <button disabled={state.kind === "saving"} onClick={() => save([], "ask")} className={`${pill} border border-slate-300 text-slate-700 hover:border-slate-400`}>
                      Not a known reason
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {state.kind === "error" && (
            <p role="alert" className="mt-3 text-sm text-rose-700">
              {state.message}{" "}
              <button onClick={() => setState({ kind: state.back })} className="underline">Try again</button>
            </p>
          )}

          {state.kind === "pick" && actorId && (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-700">Select every reason that really applies:</p>
              <div className="flex flex-wrap gap-2">
                {reasons.map((r) => {
                  const on = picked.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(r.id)}
                      className={`rounded-full px-3 py-1 text-xs ring-1 transition-colors ${on ? "bg-indigo-700 text-white ring-indigo-700" : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-400"}`}
                    >
                      {r.displayName}
                    </button>
                  );
                })}
              </div>
              <label className="block text-sm">
                <span className="text-slate-700">Note (optional)</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  rows={2}
                  placeholder="e.g. EPFO's wording for this was new to me"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <span className="text-xs text-slate-500">ID numbers are masked before saving. Avoid member names.</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => save(picked, "pick")} className={`${pill} bg-slate-900 text-white hover:bg-slate-700`}>
                  {picked.length ? `Save (${picked.length} reason${picked.length > 1 ? "s" : ""})` : "Save: not a known reason"}
                </button>
                <button onClick={() => setState({ kind: "ask" })} className={`${pill} text-slate-600 hover:text-slate-900`}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
