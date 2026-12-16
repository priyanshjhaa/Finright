/**
 * Per-case document checklist. Pure: shared by the server (building, enforcing) and the browser
 * (UI hints). The list is derived from the case's reasons in the knowledge base; the database only
 * stores what an expert changed (status, or a custom item), so KB edits flow through automatically.
 */
import type { Reason } from "@/lib/kb/schema";
import type { Stage } from "./stages";

export const DOC_STATUSES = ["pending", "received", "not_needed"] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];
export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  pending: "Pending",
  received: "Received",
  not_needed: "Not needed",
};

/** A stored change: status of a KB item, or a custom item an expert added. */
export interface DocRow {
  key: string;
  name: string;
  custom: boolean;
  status: DocStatus;
  updatedByName: string | null;
  updatedAt: string;
}

export interface ChecklistItem {
  key: string;
  name: string;
  /** "Only if…" conditions from the KB, one per reason that lists it. */
  when: string[];
  /** Reasons on this case that need it (empty for custom items). */
  reasonIds: string[];
  custom: boolean;
  /** A KB item the case's reasons no longer need. Shown for history, ignored by the gate. */
  removed: boolean;
  status: DocStatus;
  updatedByName: string | null;
  updatedAt: string | null;
}

/** KB entries that say no document is needed ("None for self-correction…") aren't checklist items. */
const isRealDocument = (name: string) => !/^none\b/i.test(name.trim());

export const kbDocKey = (name: string) =>
  "kb:" + name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export function buildChecklist(
  reasonIds: string[],
  rows: DocRow[],
  reasonById: (id: string) => Pick<Reason, "documentsNeeded"> | undefined,
): ChecklistItem[] {
  const stored = new Map(rows.map((r) => [r.key, r]));
  const items = new Map<string, ChecklistItem>();

  // One item per distinct document, even when several reasons ask for it.
  for (const rid of reasonIds) {
    for (const d of reasonById(rid)?.documentsNeeded ?? []) {
      if (!isRealDocument(d.name)) continue;
      const key = kbDocKey(d.name);
      const item = items.get(key) ?? {
        key, name: d.name, when: [], reasonIds: [], custom: false, removed: false,
        status: "pending" as DocStatus, updatedByName: null, updatedAt: null,
      };
      if (!item.reasonIds.includes(rid)) item.reasonIds.push(rid);
      if (d.when && !item.when.includes(d.when)) item.when.push(d.when);
      items.set(key, item);
    }
  }
  for (const item of items.values()) {
    const s = stored.get(item.key);
    if (s) Object.assign(item, { status: s.status, updatedByName: s.updatedByName, updatedAt: s.updatedAt });
  }

  const extra: ChecklistItem[] = [];
  for (const r of rows) {
    if (items.has(r.key)) continue;
    // A KB item that's no longer needed only matters if someone already acted on it.
    if (!r.custom && r.status === "pending") continue;
    extra.push({
      key: r.key, name: r.name, when: [], reasonIds: [], custom: r.custom, removed: !r.custom,
      status: r.status, updatedByName: r.updatedByName, updatedAt: r.updatedAt,
    });
  }
  return [...items.values(), ...extra.filter((e) => e.custom), ...extra.filter((e) => e.removed)];
}

export function docProgress(items: ChecklistItem[]) {
  const counted = items.filter((i) => !i.removed);
  const pending = counted.filter((i) => i.status === "pending");
  return { total: counted.length, done: counted.length - pending.length, pending: pending.map((i) => i.name) };
}

/** Moving on to refiling needs every document received or marked not needed. */
export const DOC_GATED_STAGES: readonly Stage[] = ["READY_TO_REFILE", "REFILED"];

export function docsBlock(to: Stage, pendingNames: string[]): string | null {
  if (!DOC_GATED_STAGES.includes(to) || pendingNames.length === 0) return null;
  const n = pendingNames.length;
  const list = pendingNames.slice(0, 3).join("; ") + (n > 3 ? `; and ${n - 3} more` : "");
  return `${n} document${n > 1 ? "s" : ""} still pending: ${list}. Mark each one received or not needed first.`;
}
