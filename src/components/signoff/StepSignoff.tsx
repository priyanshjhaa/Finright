"use client";

import { useState } from "react";
import { useActingAs } from "@/components/ui/ActingAs";
import { api, ApiError } from "@/lib/client/api";
import type { SignoffEntry, SignoffOverview, StepSignoff } from "@/lib/signoff/types";
import { useSetSignoffs, useSignoffs } from "./useSignoffs";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const names = (es: SignoffEntry[]) =>
  es.length <= 2 ? es.map((e) => e.expertName).join(" and ") : `${es[0].expertName} and ${es.length - 1} others`;

/** One line under a fix step: who signed it off, an open flag, or that it still needs a look. */
export function StepSignoffLine({ reasonId, stepIndex, editable = false }: { reasonId: string; stepIndex: number; editable?: boolean }) {
  const { status, data } = useSignoffs();
  const s = data?.byReason[reasonId]?.[stepIndex];
  if (status !== "ready" || !s) return null;
  return (
    <div className="space-y-1.5">
      <StatusText s={s} />
      {editable && <Actions reasonId={reasonId} s={s} />}
    </div>
  );
}

function StatusText({ s }: { s: StepSignoff }) {
  switch (s.state) {
    case "signed_off":
      return (
        <p className="text-xs text-emerald-800">
          <span aria-hidden>✓ </span>Signed off by {names(s.approvals)} · {day(s.approvals[0].at)}
        </p>
      );
    case "flagged":
      return (
        <div className="text-xs text-rose-800 space-y-0.5">
          {s.flags.map((f) => (
            <p key={f.actorId}>
              <span aria-hidden>⚑ </span>Flagged by {f.expertName} · {day(f.at)}: <span className="italic">“{f.note}”</span>
            </p>
          ))}
          {s.approvals.length > 0 && <p className="text-slate-500">Also signed off by {names(s.approvals)}.</p>}
        </div>
      );
    case "outdated":
      return (
        <p className="text-xs text-amber-800">
          <span aria-hidden>↻ </span>Changed since {s.previous?.expertName}{" "}
          {s.previous?.decision === "flagged" ? "flagged" : "signed off"} the earlier wording on {s.previous && day(s.previous.at)}.
          Needs a fresh sign-off.
        </p>
      );
    case "none":
      return <p className="text-xs text-slate-400">Not signed off by an expert yet</p>;
  }
}

function Actions({ reasonId, s }: { reasonId: string; s: StepSignoff }) {
  const { actorId } = useActingAs();
  const setSignoffs = useSetSignoffs();
  const [mode, setMode] = useState<"idle" | "flag" | "busy">("idle");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!actorId) return null;

  const mine = s.approvals.some((a) => a.actorId === actorId) ? "approved" : s.flags.some((f) => f.actorId === actorId) ? "flagged" : null;
  const step = { reasonId, stepIndex: s.stepIndex, stepHash: s.stepHash, actorId };

  async function send(method: "POST" | "DELETE", extra?: { decision: "approved" | "flagged"; note?: string }) {
    setMode("busy");
    setError(null);
    try {
      setSignoffs(await api<SignoffOverview>("/api/signoffs", { method, json: { ...step, ...extra } }));
      setMode("idle");
      setNote("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save. Please try again.");
      setMode(extra?.decision === "flagged" ? "flag" : "idle");
    }
  }

  const link = "text-xs font-medium hover:underline disabled:opacity-50";
  return (
    <div className="text-xs">
      {mode === "flag" ? (
        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-start"
          onSubmit={(e) => {
            e.preventDefault();
            send("POST", { decision: "flagged", note });
          }}
        >
          <label className="sr-only" htmlFor={`flag-${s.stepHash}`}>What is wrong with this step?</label>
          <textarea
            id={`flag-${s.stepHash}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            autoFocus
            placeholder="What's wrong or out of date? (required)"
            className="w-full sm:max-w-md rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-100"
          />
          <div className="flex gap-3 sm:pt-1">
            <button type="submit" disabled={note.trim().length < 5} className={`${link} text-rose-700`}>Flag step</button>
            <button type="button" onClick={() => { setMode("idle"); setError(null); }} className={`${link} text-slate-500`}>Cancel</button>
          </div>
        </form>
      ) : mine ? (
        <button disabled={mode === "busy"} onClick={() => send("DELETE")} className={`${link} text-slate-500`}>
          {mine === "approved" ? "Withdraw my sign-off" : "Withdraw my flag"}
        </button>
      ) : (
        <div className="flex gap-4">
          <button disabled={mode === "busy"} onClick={() => send("POST", { decision: "approved" })} className={`${link} text-emerald-700`}>
            Sign off
          </button>
          <button disabled={mode === "busy"} onClick={() => setMode("flag")} className={`${link} text-rose-700`}>
            Flag an issue
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-rose-700">{error}</p>}
    </div>
  );
}

/** "3 of 5 steps signed off" for a reason header. */
export function ReasonSignoffCount({ reasonId }: { reasonId: string }) {
  const { data } = useSignoffs();
  const steps = data?.byReason[reasonId];
  if (!steps) return null;
  const done = steps.filter((s) => s.state === "signed_off").length;
  const flagged = steps.filter((s) => s.state === "flagged").length;
  return (
    <span className={`mt-1 block text-[11px] ${flagged ? "text-rose-700" : done === steps.length ? "text-emerald-700" : "text-slate-500"}`}>
      {done}/{steps.length} steps signed off{flagged ? ` · ${flagged} flagged` : ""}
    </span>
  );
}

/** Stats tile for the knowledge-base page (needs the database, so it loads on the client). */
export function SignoffStat() {
  const { status, data } = useSignoffs();
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <dt className="text-xs text-slate-500">Signed off by an expert</dt>
      <dd className="mt-1 font-serif text-3xl tracking-tight text-emerald-700">
        {status === "ready" ? data.totals.signed_off : status === "error" ? "–" : <span className="inline-block h-7 w-8 rounded bg-slate-100 animate-pulse align-middle" />}
        {status === "ready" && data.totals.flagged > 0 && (
          <span className="ml-2 align-middle font-sans text-xs text-rose-700">{data.totals.flagged} flagged</span>
        )}
      </dd>
    </div>
  );
}
