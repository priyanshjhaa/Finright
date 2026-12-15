"use client";

import { useEffect, useRef, useState } from "react";
import { STAGE_LABEL, isReopen, type Stage } from "@/lib/cases/stages";

/** Asks for the reason required by escalations and reopenings. */
export function TransitionDialog({
  from, to, caseRef, busy, onCancel, onConfirm,
}: { from: Stage; to: Stage; caseRef: string; busy?: boolean; onCancel: () => void; onConfirm: (note: string) => void }) {
  const [note, setNote] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const reopen = isReopen(from, to);
  const valid = note.trim().length >= 5;
  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="td-title"
      onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h2 id="td-title" className="font-semibold text-slate-900">
          {reopen ? `Reopen ${caseRef}?` : `Move ${caseRef} to ${STAGE_LABEL[to]}`}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {reopen
            ? "Settled cases can only be reopened with a reason. It goes back to Rejected and the reason is logged."
            : `${STAGE_LABEL[from]} → ${STAGE_LABEL[to]}. A reason is required and will appear in the activity log.`}
        </p>
        <textarea
          ref={ref}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={reopen ? "e.g. Amount returned by bank. Account closed." : "e.g. Employer unresponsive for 3 weeks"}
          className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
          aria-label="Reason"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
          <button
            disabled={!valid || busy}
            onClick={() => onConfirm(note.trim())}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "Saving…" : reopen ? "Reopen case" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
