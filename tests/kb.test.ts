import { describe, expect, it } from "vitest";
import { kb, kbStats, reasonById } from "@/lib/kb";
import { checkIntegrity } from "@/lib/kb/schema";

const REQUIRED = [
  "NAME_MISMATCH", "DOB_MISMATCH", "AADHAAR_NOT_SEEDED", "BANK_DETAILS_MISMATCH", "KYC_INCOMPLETE",
  "DATE_OF_EXIT_MISSING", "SERVICE_OVERLAP_MULTIPLE_IDS", "UAN_NOT_ACTIVATED", "CHEQUE_OR_SIGNATURE_UNCLEAR",
  "FORM_15G_15H_ISSUE", "CLAIM_ALREADY_SETTLED", "NOT_ELIGIBLE",
];

describe("knowledge base", () => {
  it("passes integrity checks", () => expect(checkIntegrity(kb)).toEqual([]));

  it("covers every reason required by the brief", () => {
    for (const id of REQUIRED) expect(reasonById.has(id), id).toBe(true);
  });

  it("every reason has matchers, documents/caveats, and at least one source", () => {
    for (const r of kb.reasons) {
      expect(r.matchers.strongPhrases.length, r.id).toBeGreaterThan(0);
      expect(r.sourceIds.length, r.id).toBeGreaterThan(0);
      expect(r.typicalResolution.isEstimate).toBe(true);
    }
  });

  it("observed remarks are covered by that reason's strong phrases (case-insensitive)", () => {
    for (const r of kb.reasons) {
      if (r.id === "UNSPECIFIED_REMARK") continue; // "OK" is handled specially by the classifier
      for (const o of r.observedRemarks) {
        const text = o.text.toLowerCase().replace(/[^a-z0-9 ,]/g, " ").replace(/\s+/g, " ");
        const hit = r.matchers.strongPhrases.some((p) =>
          text.includes(p.toLowerCase().replace(/[^a-z0-9 ,]/g, " ").replace(/\s+/g, " ")),
        );
        expect(hit, `${r.id}: "${o.text}"`).toBe(true);
      }
    }
  });

  it("flags rules-in-flux content for expert verification", () => {
    const ne = reasonById.get("NOT_ELIGIBLE")!;
    expect(ne.status).toBe("rules_in_flux");
    expect(ne.fixSteps.some((s) => s.verification === "needs_expert_verification")).toBe(true);
  });

  it("reports stats", () => {
    const s = kbStats();
    expect(s.official + s.secondary + s.needsExpert).toBe(s.steps);
  });
});
