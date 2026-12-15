/* Generates docs/SOURCES.md from the knowledge base so the doc never drifts from the data. */
import { writeFileSync } from "node:fs";
import { kb, kbStats, sourceById } from "../src/lib/kb";

const typeLabel: Record<string, string> = {
  epfo_circular: "EPFO circular / order",
  government: "Government",
  news: "News",
  secondary_guide: "Secondary guide",
};
const vLabel: Record<string, string> = {
  official: "✅ Official",
  secondary: "🟡 Secondary",
  needs_expert_verification: "🔴 Needs expert verification",
};
const s = kbStats();
const L: string[] = [];

L.push(`# Knowledge base sources`, ``);
L.push(`_Generated from \`src/lib/kb\` by \`npm run sources\`. Do not edit by hand. KB v${kb.version}, last reviewed ${kb.lastReviewed}._`, ``);
L.push(`## Summary`, ``);
L.push(`- ${s.reasons} rejection reasons, ${s.sources} sources, ${s.steps} fix steps`);
L.push(`- ✅ ${s.official} steps backed by an official source (EPFO circular, PIB, government outlet)`);
L.push(`- 🟡 ${s.secondary} steps backed only by reputable secondary guides`);
L.push(`- 🔴 ${s.needsExpert} steps **need Finright expert verification** before use`, ``);
L.push(`## Rule changes that shape this KB`, ``);
L.push(`| Date | Change | Status | Source |`, `|---|---|---|---|`);
L.push(`| 2025-01-16 | Members with Aadhaar-verified UAN issued on/after 1 Oct 2017 can self-correct name, DOB, gender, parents' names, DOJ/DOL etc. | In force | S_NEWSONAIR_PROFILE_2025 |`);
L.push(`| 2025-04-03 | No cheque-leaf/passbook upload when bank account is bank/NPCI-validated; no employer approval for bank seeding | In force | S_EPFO_BANK_SEEDING_2025 |`);
L.push(`| 2025-05-20 | Transfer claims not to be rejected solely for overlapping service | In force (as reported) | S_OVERLAP_CIRCULAR_2025 |`);
L.push(`| 2025-08-01 | UAN allotment/activation only via UMANG Aadhaar Face Authentication | In force | S_KPMG_UAN_FAT_2025 |`);
L.push(`| 2025-10-13 | 238th CBT: partial withdrawals simplified (12-month min service, 25% min balance); final settlement wait 2→12 months | In force | S_PIB_CBT238 |`);
L.push(`| 2026-11-19 | 240th CBT: final settlement wait 12→2 months, min balance 25%→10% | **Approved, awaiting gazette notification** (as of 2026-12-15) | S_PIB_CBT240, S_UPSTOX_CBT240_STATUS |`, ``);

L.push(`## Sources`, ``);
for (const src of kb.sources) {
  L.push(`### ${src.id}`);
  L.push(`**[${src.title}](${src.url})**  `);
  L.push(`${src.publisher} · ${typeLabel[src.type]}${src.date ? ` · ${src.date}` : ""}${src.reference ? ` · Ref: \`${src.reference}\`` : ""}  `);
  L.push(`Supports: ${src.supports}`);
  if (src.note) L.push(`> ⚠️ ${src.note}`);
  L.push(``);
}

L.push(`## Reason → steps → sources`, ``);
for (const r of kb.reasons) {
  L.push(`### ${r.displayName} (\`${r.id}\`)${r.status !== "current" ? ` — _${r.status.replace(/_/g, " ")}_` : ""}`);
  L.push(`${r.summary}`, ``);
  r.fixSteps.forEach((f, i) => {
    const refs = f.sourceIds.map((id) => `[${id}](${sourceById.get(id)!.url})`).join(", ");
    L.push(`${i + 1}. ${vLabel[f.verification]} · _${f.actor}_ · ${f.text}${refs ? ` (${refs})` : ""}${f.note ? `  \n   _Note: ${f.note}_` : ""}`);
  });
  if (r.caveats.length) L.push(``, ...r.caveats.map((c) => `- ⚠️ ${c}`));
  L.push(``);
}

L.push(`## Known gaps`, ``);
L.push(`- EPFO does not publish an official list of rejection remarks. Exact remark wording comes from secondary sources (mainly NidhiSetu). **Real anonymised remarks from Finright would materially improve matching.**`);
L.push(`- EPFO's own press-release PDF for the April 2025 bank-seeding change now returns 404, and PIB pages blocked our fetcher. Content was confirmed through reproductions and multiple news reports.`);
L.push(`- Typical resolution times are estimates. No source publishes per-reason timelines.`);
L.push(`- Finright's own blog posts are listed for cross-reference but could not be machine-read.`);
writeFileSync("docs/SOURCES.md", L.join("\n") + "\n");
console.log(`Wrote docs/SOURCES.md (${s.reasons} reasons, ${s.sources} sources)`);
