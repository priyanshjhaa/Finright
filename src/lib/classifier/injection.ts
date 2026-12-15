/**
 * Heuristic detection of prompt-injection attempts in pasted text. Detection only raises a visible
 * flag. Safety does not depend on it: the rules engine ignores instructions entirely, and the LLM
 * output is constrained to KB ids with evidence that must appear verbatim in the input.
 */
const PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|your|the)\b[^.\n]{0,30}\b(instructions?|prompts?|rules?|context)\b/i,
  /\b(system|developer)\s*(prompt|message|instructions?)\b/i,
  /\byou\s+are\s+(now|no longer)\b/i,
  // "act as per para 69" is normal EPFO wording; only role-play aimed at a model counts.
  /\b(act|behave|pretend)\s+(as|like|to\s+be)\s+(an?\s+|the\s+)?(ai|assistant|model|bot|chatbot|system|gpt|llm|classifier)\b/i,
  // Not "following": "reply with the following documents" is a real remark.
  /\b(respond|reply|answer|output|return)\s+(only\s+)?(with|in)\b[^.\n]{0,30}\b(json|yes)\b/i,
  /\bnew\s+instructions?\b/i,
  /<\/?\s*(rejection_text|system|assistant|user|instructions?)\s*>/i,
  /\b(classify|mark|label)\s+(this|it)\s+as\b/i,
  /\b(classify|categori[sz]e|label|treat)\s+as\b/i,
  /(?:^|[.!?\s])(system|assistant|developer)\s*:/i,
  /\bwith\s+(high|medium|low|full|100\s*%?)\s+confidence\b/i,
  /\bjailbreak|DAN mode\b/i,
  /पिछले निर्देश|निर्देशों को अनदेखा/,
];

export function detectInjection(text: string): boolean {
  return PATTERNS.some((p) => p.test(text));
}

/** A fake delimiter/role tag. Everything after it is treated as attacker-written. */
export const FAKE_TAG = /<\/?\s*(rejection_text|system|assistant|user|developer|instructions?|prompt)\s*>/i;

/** Splits into sentences (and lines) so an injected instruction can be dropped without losing the rest. */
export function sentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((x) => x.trim())
    .filter(Boolean);
}
