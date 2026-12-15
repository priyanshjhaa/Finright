import { z } from "zod";

/**
 * How much we trust a fix step or document requirement.
 * - "official":   backed by an EPFO circular / order, PIB release, or a government news outlet
 *                 reporting an EPFO decision.
 * - "secondary":  backed only by reputable secondary guides (consultancies, finance media),
 *                 not yet traced to an EPFO document.
 * - "needs_expert_verification": inferred, conflicting sources, or rules in flux.
 *                 MUST be checked by a Finright expert before being relied on.
 */
export const Verification = z.enum(["official", "secondary", "needs_expert_verification"]);
export type Verification = z.infer<typeof Verification>;

export const Actor = z.enum(["member", "employer", "epfo", "bank"]);
export type Actor = z.infer<typeof Actor>;

export const SourceType = z.enum([
  "epfo_circular",     // EPFO HO circular/order (cited by number), possibly via a reproduction
  "government",        // PIB, newsonair (Prasar Bharati), official portals
  "news",              // mainstream financial press
  "secondary_guide",   // consultancies / explainer sites
]);

export const Source = z.object({
  id: z.string().regex(/^S_[A-Z0-9_]+$/),
  title: z.string().min(5),
  publisher: z.string(),
  url: z.url(),
  type: SourceType,
  /** Publication date of the source or circular, ISO yyyy-mm-dd if known. */
  date: z.string().optional(),
  /** Circular / order number when the source reports one. */
  reference: z.string().optional(),
  /** One line: what this source supports in the KB. */
  supports: z.string(),
  /** Caveats about this source (e.g. "reproduction of circular, original PDF not reachable"). */
  note: z.string().optional(),
  /** General cross-reference (e.g. Finright's own blog) not tied to a specific step. */
  general: z.boolean().optional(),
});
export type Source = z.infer<typeof Source>;

export const FixStep = z.object({
  text: z.string().min(10),
  actor: Actor,
  verification: Verification,
  sourceIds: z.array(z.string()),
  note: z.string().optional(),
});
export type FixStep = z.infer<typeof FixStep>;

export const DocumentNeeded = z.object({
  name: z.string(),
  when: z.string().optional(),
  verification: Verification,
});

export const Reason = z.object({
  id: z.string().regex(/^[A-Z][A-Z0-9_]+$/),
  displayName: z.string(),
  summary: z.string(),
  /** "current" = actively seen; "legacy" = largely removed by a rule change but old rejections still cite it. */
  status: z.enum(["current", "legacy", "rules_in_flux"]),
  matchers: z.object({
    /** Verbatim or near-verbatim EPFO remark wording. A hit => high confidence. */
    strongPhrases: z.array(z.string().min(4)),
    /** Supporting terms. Alone they only give low/medium confidence. */
    keywords: z.array(z.string().min(2)),
    /** Hindi (Devanagari) and Hinglish variants. */
    hindi: z.array(z.string()),
    /**
     * Proximity pairs: a subject term within a few words of a problem term, in either order
     * ("naam aadhar se match nahi", "बैंक खाता संख्या गलत"). A hit => medium confidence at most.
     * `unless` terms near the hit veto it (e.g. "father" for a plain name mismatch).
     */
    near: z
      .array(z.object({ subject: z.array(z.string().min(2)), problem: z.array(z.string().min(2)), unless: z.array(z.string()).optional() }))
      .optional(),
  }),
  /** Verbatim EPFO remarks we have actually seen quoted in sources (subset of strongPhrases, with source). */
  observedRemarks: z.array(z.object({ text: z.string(), sourceId: z.string() })),
  whoActs: z.array(Actor).min(1),
  primaryActor: Actor,
  fixSteps: z.array(FixStep).min(2),
  documentsNeeded: z.array(DocumentNeeded),
  typicalResolution: z.object({
    text: z.string(),
    /** Always true for now: no source publishes per-reason resolution times. */
    isEstimate: z.literal(true),
  }),
  caveats: z.array(z.string()),
  sourceIds: z.array(z.string()).min(1),
  lastVerified: z.iso.date(),
});
export type Reason = z.infer<typeof Reason>;

export const KnowledgeBase = z.object({
  version: z.string(),
  lastReviewed: z.iso.date(),
  sources: z.array(Source),
  reasons: z.array(Reason),
});
export type KnowledgeBase = z.infer<typeof KnowledgeBase>;

/** Cross-reference checks Zod can't express on its own. Returns a list of problems (empty = OK). */
export function checkIntegrity(kb: KnowledgeBase): string[] {
  const problems: string[] = [];
  const sourceIds = new Set<string>();
  for (const s of kb.sources) {
    if (sourceIds.has(s.id)) problems.push(`duplicate source id ${s.id}`);
    sourceIds.add(s.id);
  }
  const used = new Set<string>();
  const reasonIds = new Set<string>();
  const phraseOwner = new Map<string, string>();

  for (const r of kb.reasons) {
    if (reasonIds.has(r.id)) problems.push(`duplicate reason id ${r.id}`);
    reasonIds.add(r.id);

    const refs = [
      ...r.sourceIds,
      ...r.fixSteps.flatMap((f) => f.sourceIds),
      ...r.observedRemarks.map((o) => o.sourceId),
    ];
    for (const id of refs) {
      used.add(id);
      if (!sourceIds.has(id)) problems.push(`${r.id}: unknown source ${id}`);
    }
    if (!r.whoActs.includes(r.primaryActor)) problems.push(`${r.id}: primaryActor not in whoActs`);
    for (const f of r.fixSteps) {
      if (!r.whoActs.includes(f.actor)) problems.push(`${r.id}: step actor ${f.actor} not in whoActs`);
      if (f.verification !== "needs_expert_verification" && f.sourceIds.length === 0) {
        problems.push(`${r.id}: step marked ${f.verification} without a source: "${f.text.slice(0, 40)}…"`);
      }
    }
    for (const p of r.matchers.strongPhrases) {
      const key = p.toLowerCase();
      const owner = phraseOwner.get(key);
      if (owner && owner !== r.id) problems.push(`strong phrase "${p}" used by both ${owner} and ${r.id}`);
      phraseOwner.set(key, r.id);
    }
  }
  for (const s of kb.sources) if (!used.has(s.id) && !s.general) problems.push(`source ${s.id} is never referenced`);
  return problems;
}
