"use client";

import { useState } from "react";
import { useActingAs } from "@/components/ui/ActingAs";
import { relativeTime } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/client/api";
import { DOC_STATUS_LABEL, DOC_STATUSES, docProgress, type ChecklistItem, type DocStatus } from "@/lib/cases/documents";
import type { CaseDetail } from "@/lib/cases/repo";

const STATUS_STYLE: Record<DocStatus, string> = {
  pending: "bg-amber-50 text-amber-900 ring-amber-300",
  received: "bg-emerald-50 text-emerald-800 ring-emerald-300",
  not_needed: "bg-slate-100 text-slate-700 ring-slate-300",
};

/**
 * Documents this case needs, from its reasons in the knowledge base plus any an expert added.
 * "Ready to refile" stays locked until each one is received or marked not needed.
 */
export function DocumentChecklist({ c, reasonName, onUpdated, locked }: {
  c: CaseDetail;
  reasonName: (id: string) => string;
  onUpdated: (updated: CaseDetail) => void;
  locked: boolean;
}) {
  const { actorId } = useActingAs();
  const toast = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [adding, setAdding] = useState("");
  const { total, done } = docProgress(c.documents);
  const current = c.documents.filter((d) => !d.removed);
  const removed = c.documents.filter((d) => d.removed);

  async function send(busy: string, body: Record<string, unknown>) {
    if (!actorId) return toast("Pick who you are acting as first.", "error");
    setBusyKey(busy);
    try {
      onUpdated(await api<CaseDetail>(`/api/cases/${c.id}/documents`, { method: "POST", json: { ...body, actorId } }));
      return true;
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Couldn't update the checklist.", "error");
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5" aria-labelledby="docs-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="docs-heading" className="font-semibold">Documents</h2>
        {total > 0 && (
          <span className={`text-sm ${done === total ? "text-emerald-700" : "text-slate-600"}`}>
            {done === total ? "✓ All sorted" : `${done} of ${total} sorted`}
          </span>
        )}
      </div>
      {total > 0 && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}

      {current.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          No documents listed for this case&apos;s reasons. Add any you&apos;re collecting below.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {current.map((d) => (
            <Row
              key={d.key}
              d={d}
              reasonName={reasonName}
              disabled={locked || busyKey !== null}
              busy={busyKey === d.key}
              onStatus={(status) => send(d.key, { action: "set", key: d.key, status })}
              onRemove={() => send(d.key, { action: "remove", key: d.key })}
            />
          ))}
        </ul>
      )}

      <form
        className="mt-4 flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (adding.trim().length < 2) return;
          if (await send("add", { action: "add", name: adding })) setAdding("");
        }}
      >
        <label htmlFor="add-doc" className="sr-only">Add a document</label>
        <input
          id="add-doc"
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          maxLength={120}
          placeholder="Add a document, e.g. Employer's letter on DOJ"
          disabled={locked}
          className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button
          type="submit"
          disabled={locked || busyKey !== null || adding.trim().length < 2}
          className="rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {removed.length > 0 && (
        <details className="mt-3 text-xs text-slate-500">
          <summary className="cursor-pointer">No longer needed by this case&apos;s reasons ({removed.length})</summary>
          <ul className="mt-2 space-y-1">
            {removed.map((d) => (
              <li key={d.key}>{d.name} · was {DOC_STATUS_LABEL[d.status].toLowerCase()}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Row({ d, reasonName, disabled, busy, onStatus, onRemove }: {
  d: ChecklistItem;
  reasonName: (id: string) => string;
  disabled: boolean;
  busy: boolean;
  onStatus: (s: DocStatus) => void;
  onRemove: () => void;
}) {
  return (
    <li className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between ${busy ? "opacity-60" : ""}`}>
      <div className="min-w-0">
        <p className="text-sm text-slate-800">{d.name}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {d.custom ? "Added by an expert" : `For ${d.reasonIds.map(reasonName).join(", ")}`}
          {d.when.length > 0 && <> · <span className="text-slate-600">Only if {d.when.join("; or ")}</span></>}
        </p>
        {d.updatedByName && d.updatedAt && d.status !== "pending" && (
          <p className="mt-0.5 text-xs text-slate-400">
            {DOC_STATUS_LABEL[d.status]} · {d.updatedByName} · {relativeTime(d.updatedAt)}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <div role="radiogroup" aria-label={`Status of ${d.name}`} className="flex rounded-full bg-slate-50 p-0.5 ring-1 ring-inset ring-slate-200">
          {DOC_STATUSES.map((s) => {
            const on = d.status === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled || on}
                onClick={() => onStatus(s)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  on ? `ring-1 ring-inset ${STATUS_STYLE[s]}` : "text-slate-500 hover:text-slate-800 disabled:hover:text-slate-500"
                }`}
              >
                {DOC_STATUS_LABEL[s]}
              </button>
            );
          })}
        </div>
        {d.custom && (
          <button type="button" disabled={disabled} onClick={onRemove} className="text-xs text-slate-400 hover:text-rose-700 disabled:opacity-50" aria-label={`Remove ${d.name}`}>
            Remove
          </button>
        )}
      </div>
    </li>
  );
}
