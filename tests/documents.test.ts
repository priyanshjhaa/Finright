import { describe, expect, it } from "vitest";
import { buildChecklist, docProgress, docsBlock, kbDocKey, type DocRow } from "@/lib/cases/documents";
import { reasonById } from "@/lib/kb";
import type { Reason } from "@/lib/kb/schema";

type Docs = Pick<Reason, "documentsNeeded">;
const KB: Record<string, Docs> = {
  A: { documentsNeeded: [
    { name: "Aadhaar copy", verification: "official" },
    { name: "PAN", when: "if PAN is involved", verification: "secondary" },
  ] },
  B: { documentsNeeded: [
    { name: "Aadhaar copy", when: "for the employer route", verification: "secondary" },
    { name: "None for self-correction (Aadhaar OTP)", verification: "official" },
  ] },
  C: { documentsNeeded: [] },
};
const lookup = (id: string) => KB[id];
const row = (over: Partial<DocRow>): DocRow => ({
  key: kbDocKey("Aadhaar copy"), name: "Aadhaar copy", custom: false, status: "received",
  updatedByName: "Ananya Rao", updatedAt: "2026-12-10T10:00:00.000Z", ...over,
});

describe("buildChecklist", () => {
  it("lists each document once, with every reason and condition that asks for it", () => {
    const items = buildChecklist(["A", "B"], [], lookup);
    expect(items.map((i) => i.name)).toEqual(["Aadhaar copy", "PAN"]);
    expect(items[0]).toMatchObject({ reasonIds: ["A", "B"], when: ["for the employer route"], status: "pending" });
    expect(items[1].when).toEqual(["if PAN is involved"]);
  });

  it("skips KB entries that say no document is needed", () => {
    expect(buildChecklist(["B"], [], lookup).map((i) => i.name)).toEqual(["Aadhaar copy"]);
  });

  it("applies stored statuses", () => {
    const [aadhaar, pan] = buildChecklist(["A"], [row({})], lookup);
    expect(aadhaar).toMatchObject({ status: "received", updatedByName: "Ananya Rao" });
    expect(pan.status).toBe("pending");
  });

  it("includes custom items and counts them", () => {
    const items = buildChecklist(["C"], [row({ key: "custom:1", name: "Employer letter", custom: true, status: "pending" })], lookup);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ custom: true, removed: false });
    expect(docProgress(items)).toEqual({ total: 1, done: 0, pending: ["Employer letter"] });
  });

  it("keeps a KB item the reasons no longer need only if someone acted on it, and doesn't count it", () => {
    const acted = buildChecklist(["C"], [row({ status: "received" })], lookup);
    expect(acted).toHaveLength(1);
    expect(acted[0].removed).toBe(true);
    expect(docProgress(acted).total).toBe(0);
    expect(buildChecklist(["C"], [row({ status: "pending" })], lookup)).toHaveLength(0);
  });

  it("works against the real knowledge base: no reason yields an empty or 'None' item", () => {
    const all = buildChecklist([...reasonById.keys()], [], (id) => reasonById.get(id));
    expect(all.length).toBeGreaterThan(5);
    expect(all.every((i) => i.name.trim().length > 1 && !/^none\b/i.test(i.name))).toBe(true);
    expect(new Set(all.map((i) => i.key)).size).toBe(all.length);
  });
});

describe("docsBlock", () => {
  it("blocks refiling stages while anything is pending", () => {
    expect(docsBlock("READY_TO_REFILE", ["PAN"])).toMatch(/1 document still pending: PAN/);
    expect(docsBlock("REFILED", ["A", "B", "C", "D"])).toMatch(/4 documents still pending: A; B; C; and 1 more/);
  });
  it("allows other stages, and refiling once nothing is pending", () => {
    expect(docsBlock("ESCALATED", ["PAN"])).toBeNull();
    expect(docsBlock("DOCS_PENDING", ["PAN"])).toBeNull();
    expect(docsBlock("READY_TO_REFILE", [])).toBeNull();
  });
});

describe("kbDocKey", () => {
  it("is stable and readable", () => {
    expect(kbDocKey("Aadhaar (with correct name)")).toBe("kb:aadhaar-with-correct-name");
    expect(kbDocKey("PAN")).toBe(kbDocKey(" pan "));
  });
});
