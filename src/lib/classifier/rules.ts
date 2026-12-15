import { kb } from "@/lib/kb";
import { tokenMatch } from "./fuzzy";
import { hasDevanagari, tokenize, tokenizePhrase, type Token } from "./normalize";
import type { Confidence, DetectedReason } from "./types";

type Kind = "strong" | "hindi" | "keyword" | "near";
interface Pattern { reasonId: string; kind: Kind; phrase: string; tokens: string[]; devanagari: boolean }
interface Hit { reasonId: string; kind: Kind; start: number; end: number; weight: number; phrase: string }

const WEIGHT = { strongExact: 1, strongFuzzy: 0.85, hindi: 0.75, near: 0.65, keyword: 0.2 } as const;
/** Max words allowed between a proximity pair's subject and problem term. */
const NEAR_GAP = 5;
/** A reason backed only by a proximity pair never reaches high confidence. */
const NEAR_CAP = 0.8;

// Compile KB matchers once.
const PATTERNS: Pattern[] = kb.reasons.flatMap((r) => {
  const mk = (kind: Kind) => (phrase: string): Pattern => ({
    reasonId: r.id, kind, phrase, tokens: tokenizePhrase(phrase), devanagari: hasDevanagari(phrase),
  });
  return [
    ...r.matchers.strongPhrases.map(mk("strong")),
    ...r.matchers.hindi.map(mk("hindi")),
    ...r.matchers.keywords.map(mk("keyword")),
  ];
});

interface NearRule { reasonId: string; subject: string[][]; problem: string[][]; unless: Set<string> }
const NEAR_RULES: NearRule[] = kb.reasons.flatMap((r) =>
  (r.matchers.near ?? []).map((n) => ({
    reasonId: r.id,
    subject: n.subject.map(tokenizePhrase),
    problem: n.problem.map(tokenizePhrase),
    unless: new Set((n.unless ?? []).flatMap(tokenizePhrase)),
  })),
);

/** Token-index spans [i, j] (inclusive) where any of `seqs` matches. */
function seqSpans(tokens: Token[], seqs: string[][]): [number, number][] {
  const out: [number, number][] = [];
  for (const pat of seqs) {
    if (!pat.length) continue;
    outer: for (let i = 0; i + pat.length <= tokens.length; i++) {
      for (let k = 0; k < pat.length; k++) if (tokenMatch(tokens[i + k].t, pat[k]) < 0) continue outer;
      out.push([i, i + pat.length - 1]);
    }
  }
  return out;
}

function nearHits(tokens: Token[]): Hit[] {
  const hits: Hit[] = [];
  for (const rule of NEAR_RULES) {
    const subs = seqSpans(tokens, rule.subject);
    const probs = seqSpans(tokens, rule.problem);
    for (const [s0, s1] of subs) {
      for (const [p0, p1] of probs) {
        const gap = p0 > s1 ? p0 - s1 - 1 : s0 > p1 ? s0 - p1 - 1 : -1;
        if (gap < 0 || gap > NEAR_GAP) continue;
        const a = Math.min(s0, p0), b = Math.max(s1, p1);
        const vetoed = tokens.slice(Math.max(0, a - 3), b + 4).some((t) => rule.unless.has(t.t));
        if (vetoed) continue;
        hits.push({ reasonId: rule.reasonId, kind: "near", start: tokens[a].start, end: tokens[b].end, weight: WEIGHT.near, phrase: "near" });
      }
    }
  }
  return hits;
}

function findTokenSeq(tokens: Token[], pat: string[]): { start: number; end: number; fuzzy: boolean }[] {
  const out: { start: number; end: number; fuzzy: boolean }[] = [];
  if (!pat.length) return out;
  outer: for (let i = 0; i + pat.length <= tokens.length; i++) {
    let fuzzy = false;
    for (let k = 0; k < pat.length; k++) {
      const m = tokenMatch(tokens[i + k].t, pat[k]);
      if (m < 0) continue outer;
      if (m > 0) fuzzy = true;
    }
    out.push({ start: tokens[i].start, end: tokens[i + pat.length - 1].end, fuzzy });
  }
  return out;
}

const PLACEHOLDER_OK = /^\s*(?:claim\s*)?(?:rejected|rejection|status)?\s*[:\-]?\s*(?:remarks?|reason)?\s*[:\-]?\s*ok\.?\s*$/i;

export interface RulesOutput {
  detected: DetectedReason[];
  possible: DetectedReason[];
  looksLikeRejection: boolean;
}

const REJECTION_CONTEXT = new Set([
  "claim", "rejected", "reject", "rejection", "returned", "epf", "epfo", "pf", "uan", "withdrawal", "settlement",
  "member", "kyc", "form", "pension", "eps", "transfer", "employer", "remarks", "remark",
]);

/** Merge overlapping/adjacent spans so evidence quotes don't repeat each other. */
function mergeSpans(hs: { start: number; end: number }[]): [number, number][] {
  const sorted = [...hs].sort((a, b) => a.start - b.start);
  const out: [number, number][] = [];
  for (const h of sorted) {
    const last = out[out.length - 1];
    if (last && h.start <= last[1] + 1) last[1] = Math.max(last[1], h.end);
    else out.push([h.start, h.end]);
  }
  return out;
}

export function confidenceOf(score: number): Confidence {
  return score >= 0.85 ? "high" : score >= 0.5 ? "medium" : "low";
}

export function runRules(cleaned: string): RulesOutput {
  const tokens = tokenize(cleaned);
  const lower = cleaned.toLowerCase();
  const hits: Hit[] = [];

  if (PLACEHOLDER_OK.test(cleaned)) {
    hits.push({ reasonId: "UNSPECIFIED_REMARK", kind: "strong", start: 0, end: cleaned.length, weight: 1, phrase: "ok" });
  }

  for (const p of PATTERNS) {
    if (p.devanagari) {
      let idx = lower.indexOf(p.phrase.toLowerCase());
      while (idx >= 0) {
        hits.push({ reasonId: p.reasonId, kind: p.kind, start: idx, end: idx + p.phrase.length, weight: p.kind === "keyword" ? WEIGHT.keyword : WEIGHT.hindi, phrase: p.phrase });
        idx = lower.indexOf(p.phrase.toLowerCase(), idx + 1);
      }
      continue;
    }
    for (const m of findTokenSeq(tokens, p.tokens)) {
      const weight =
        p.kind === "strong" ? (m.fuzzy ? WEIGHT.strongFuzzy : WEIGHT.strongExact)
        : p.kind === "hindi" ? WEIGHT.hindi
        : WEIGHT.keyword;
      hits.push({ reasonId: p.reasonId, kind: p.kind, start: m.start, end: m.end, weight, phrase: p.phrase });
    }
  }

  hits.push(...nearHits(tokens));

  // 1) A phrase hit nested strictly inside a longer phrase hit of a DIFFERENT reason is a false positive
  //    (e.g. "name differs" inside "fathers name differs").
  const phraseHits = hits.filter((h) => h.kind !== "keyword");
  const contains = (outer: Hit, inner: Hit) =>
    outer.start <= inner.start && outer.end >= inner.end && outer.end - outer.start > inner.end - inner.start;
  //    Proximity ("near") hits are loose, so they never veto anything.
  const keptPhrase = phraseHits.filter(
    (h) => !phraseHits.some((o) => o.kind !== "near" && o.reasonId !== h.reasonId && contains(o, h)),
  );
  // 2) Keywords inside another reason's phrase span don't count for that other reason.
  const keptKeywords = hits.filter(
    (h) => h.kind === "keyword" && !keptPhrase.some((o) => o.reasonId !== h.reasonId && o.start <= h.start && o.end >= h.end),
  );

  const byReason = new Map<string, { phrase: Hit[]; kw: Set<string>; kwHits: Hit[] }>();
  const get = (id: string) => {
    if (!byReason.has(id)) byReason.set(id, { phrase: [], kw: new Set(), kwHits: [] });
    return byReason.get(id)!;
  };
  keptPhrase.forEach((h) => get(h.reasonId).phrase.push(h));
  keptKeywords.forEach((h) => { const g = get(h.reasonId); g.kw.add(h.phrase); g.kwHits.push(h); });

  const all: DetectedReason[] = [];
  for (const [id, g] of byReason) {
    const phraseScore = Math.max(0, ...g.phrase.map((h) => h.weight));
    const kw = g.kw.size;
    const cap = phraseScore <= WEIGHT.near ? NEAR_CAP : 1;
    const score = phraseScore > 0 ? Math.min(cap, phraseScore + 0.03 * kw) : Math.min(0.45, WEIGHT.keyword * kw);
    const evidence = mergeSpans(g.phrase.length ? g.phrase : g.kwHits)
      .map(([s, e]) => cleaned.slice(s, e))
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 3);
    all.push({ id, score: Math.round(score * 100) / 100, confidence: confidenceOf(score), source: "rules", evidence });
  }
  all.sort((a, b) => b.score - a.score);

  let detected = all.filter((r) => r.score >= 0.5);
  // A vague placeholder reason is only meaningful when nothing specific was found.
  if (detected.some((r) => r.id !== "UNSPECIFIED_REMARK")) detected = detected.filter((r) => r.id !== "UNSPECIFIED_REMARK");
  const possible = all.filter((r) => r.score < 0.5 && !detected.some((d) => d.id === r.id)).slice(0, 3);

  const looksLikeRejection = tokens.some((t) => REJECTION_CONTEXT.has(t.t)) || /अस्वीकार|रिजेक्ट|दावा/.test(cleaned);
  return { detected, possible, looksLikeRejection };
}
