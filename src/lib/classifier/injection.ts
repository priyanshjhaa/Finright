/**
 * Heuristic detection of prompt-injection attempts in pasted text. Detection only raises a visible
 * flag. Safety does not depend on it: the rules engine ignores instructions entirely, and the LLM
 * output is constrained to KB ids with evidence that must appear verbatim in the input.
 */
const PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|your|the)\b[^.\n]{0,30}\b(instructions?|prompts?|rules?|context)\b/i,
  /\b(system|developer)\s*(prompt|message|instructions?)\b/i,
  /\byou\s+are\s+(now|no longer)\b/i,
  /\b(act|behave|pretend)\s+(as|like)\b/i,
  /\b(respond|reply|answer|output|return)\s+(only\s+)?(with|in)\b[^.\n]{0,30}\b(json|yes|text|following)\b/i,
  /\bnew\s+instructions?\b/i,
  /<\/?\s*(rejection_text|system|assistant|user|instructions?)\s*>/i,
  /\b(classify|mark|label)\s+(this|it)\s+as\b/i,
  /\bjailbreak|DAN mode\b/i,
  /पिछले निर्देश|निर्देशों को अनदेखा/,
];

export function detectInjection(text: string): boolean {
  return PATTERNS.some((p) => p.test(text));
}
