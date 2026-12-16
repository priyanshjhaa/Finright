"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { afterCaseCreated } from "@/lib/client/queries";
import { CLAIM_TYPES, CLAIM_TYPE_LABEL, type ClaimType } from "@/lib/cases/stages";
import { useActingAs } from "@/components/ui/ActingAs";
import { useToast } from "@/components/ui/Toast";

type Dup = { id: string; ref: string; stage: string; createdAt: string };

export function CreateCaseForm({ rejectionText }: { rejectionText: string }) {
  const { experts, actorId } = useActingAs();
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [uan, setUan] = useState("");
  const [claimType, setClaimType] = useState<ClaimType | "">("");
  const [assignee, setAssignee] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dup, setDup] = useState<Dup | null>(null);

  const uanDigits = uan.replace(/\D/g, "");
  const uanError = uan && uanDigits.length !== 12 ? "UAN must be 12 digits" : null;
  const valid = name.trim().length >= 2 && uanDigits.length === 12 && claimType;

  async function submit(confirmDuplicate = false) {
    if (!actorId) return setError("Pick who you are acting as (top right).");
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ id: string; ref: string }>("/api/cases", {
        method: "POST",
        json: { memberName: name, uan: uanDigits, claimType, rejectionText, assignedExpertId: assignee || actorId, actorId, confirmDuplicate },
      });
      afterCaseCreated(qc);
      toast(`${res.ref} created`, "success");
      router.push(`/cases/${res.id}`);
    } catch (e) {
      const err = e as ApiError;
      if (err.code === "DUPLICATE") setDup(err.data as Dup);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-700">Track this rejection through to payout.</p>
        <button onClick={() => setOpen(true)} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
          Create case
        </button>
      </div>
    );
  }

  const input = "w-full rounded-full border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200";
  return (
    <form
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
      onSubmit={(e) => { e.preventDefault(); if (valid && !busy) submit(false); }}
    >
      <div>
        <h3 className="font-serif text-xl">Create case</h3>
        <p className="text-xs text-slate-500">Name and UAN are masked before saving. The full UAN is never stored.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-slate-700">Member name</span>
          <input className={`${input} mt-1`} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="off" required />
        </label>
        <label className="text-sm">
          <span className="text-slate-700">UAN</span>
          <input
            className={`${input} mt-1 font-mono ${uanError ? "border-rose-400" : ""}`}
            value={uan}
            onChange={(e) => { setUan(e.target.value); setDup(null); }}
            inputMode="numeric"
            maxLength={16}
            placeholder="12 digits"
            autoComplete="off"
            aria-invalid={!!uanError}
            required
          />
          {uanError && <span className="text-xs text-rose-700">{uanError}</span>}
        </label>
        <label className="text-sm">
          <span className="text-slate-700">Claim type</span>
          <select className={`${input} mt-1`} value={claimType} onChange={(e) => setClaimType(e.target.value as ClaimType)} required>
            <option value="" disabled>Select…</option>
            {CLAIM_TYPES.map((t) => <option key={t} value={t}>{CLAIM_TYPE_LABEL[t]}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-slate-700">Assign to</span>
          <select className={`${input} mt-1`} value={assignee || actorId || ""} onChange={(e) => setAssignee(e.target.value)}>
            {experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
      </div>

      {dup && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">Possible duplicate</p>
          <p>
            <Link href={`/cases/${dup.id}`} className="font-medium underline">{dup.ref}</Link> already has the same UAN and the same
            rejection remark (created {new Date(dup.createdAt).toLocaleDateString("en-IN")}).
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link href={`/cases/${dup.id}`} className="rounded-lg bg-white px-3 py-1.5 font-medium ring-1 ring-amber-300 hover:bg-amber-100">Open {dup.ref}</Link>
            <button type="button" disabled={busy} onClick={() => submit(true)} className="rounded-lg px-3 py-1.5 text-amber-900 hover:bg-amber-100">
              Create anyway
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
        <button type="submit" disabled={!valid || busy || !!dup} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Creating…" : "Create case"}
        </button>
      </div>
    </form>
  );
}
