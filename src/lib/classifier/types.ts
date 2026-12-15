import type { PiiType } from "@/lib/pii/mask";

export type Confidence = "high" | "medium" | "low";
export type DetectionSource = "rules" | "ai";

export interface DetectedReason {
  id: string;
  confidence: Confidence;
  /** 0..1 rules score; AI results get a fixed score by confidence. */
  score: number;
  source: DetectionSource;
  /** Exact snippets from the (masked, cleaned) input that triggered this reason. */
  evidence: string[];
}

export type ClassifyStatus =
  | "identified"      // at least one reason with medium/high confidence
  | "needs_review"    // something found but too weak/vague to act on
  | "no_reason_found" // nothing recognisable
  | "invalid_input";  // empty / too short / too long

export type InputIssueCode = "EMPTY" | "TOO_SHORT" | "TOO_LONG";

export type AiStatus =
  | "not_configured"   // no API key: rules-only mode
  | "not_needed"       // rules were confident
  | "used"             // AI was consulted and returned valid output
  | "no_match"         // AI consulted, found nothing valid
  | "unavailable";     // timeout / rate limit / error / invalid output after retry

export interface ClassifyResult {
  status: ClassifyStatus;
  inputIssue?: { code: InputIssueCode; message: string };
  reasons: DetectedReason[];
  /** Low-confidence hints. Never presented as the answer. */
  possibleReasons: DetectedReason[];
  method: "rules" | "rules+ai";
  ai: { status: AiStatus; provider?: string; detail?: string };
  flags: {
    injectionSuspected: boolean;
    pii: Partial<Record<PiiType, number>>;
    hasHindi: boolean;
  };
  /** Cleaned, PII-masked text: the only form of the input that leaves this module. */
  maskedText: string;
  stats: { inputChars: number };
}

export const MAX_INPUT_CHARS = 10_000;
export const MIN_MEANINGFUL_CHARS = 12;
