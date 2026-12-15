/**
 * Cleans pasted text (formatting noise, HTML, markdown, zero-width chars, odd Unicode) into a
 * single display string, and tokenizes it for matching. Token offsets point into the cleaned
 * string so evidence can be quoted exactly.
 */

const ZERO_WIDTH = /[​-‍⁠﻿­]/g;

export function cleanText(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(ZERO_WIDTH, "")
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/?[a-z][^>]*>/gi, " ") // HTML tags
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/[*_`#>|~]+/g, " ") // markdown / table noise
    .replace(/[‘’ʼ]/g, "'") // curly apostrophes
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Spelling variants collapsed to one canonical token (applied to text AND phrases). */
const CANONICAL: Record<string, string> = {
  aadhar: "aadhaar",
  adhar: "aadhaar",
  adhaar: "aadhaar",
  aadhr: "aadhaar",
  chq: "cheque",
  acct: "account",
  khata: "account",
  father: "fathers",
  settle: "settled",
  mismatched: "mismatch",
  missmatch: "mismatch",
  mismatching: "mismatch",
  differ: "differs",
  different: "differs",
  nahin: "nahi",
  nhi: "nahi",
  memberid: "member id",
};

export interface Token {
  /** canonical lowercase form used for matching */
  t: string;
  start: number;
  end: number;
}

const WORD_RE = /[a-z0-9ऀ-ॣ०-ॿ\u0000]+/g;

export function tokenize(cleaned: string): Token[] {
  const lower = cleaned.toLowerCase();
  // Apostrophes inside words are joiners ("father's" -> "fathers"); \u0000 keeps offsets stable.
  const joined = lower.replace(/([a-z])'([a-z])/g, "$1\u0000$2");
  const out: Token[] = [];
  for (const m of joined.matchAll(WORD_RE)) {
    const raw = m[0].replace(/\u0000/g, "");
    if (!raw) continue;
    const canon = CANONICAL[raw] ?? raw;
    for (const part of canon.split(" ")) out.push({ t: part, start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

export function tokenizePhrase(phrase: string): string[] {
  return tokenize(cleanText(phrase)).map((x) => x.t);
}

/** Loose comparison form for checking LLM evidence quotes against the input. */
export function loose(s: string): string {
  return cleanText(s).toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, " ").trim();
}

export const hasDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);
