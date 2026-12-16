import { kb, reasonById } from "@/lib/kb";
import { maskPii } from "@/lib/pii/mask";
import { detectInjection, FAKE_TAG, sentences } from "./injection";
import { createOpenAiCompatibleClient, LlmError, LlmOutput, type LlmClient } from "./llm";
import { cleanText, hasDevanagari, loose } from "./normalize";
import { runRules } from "./rules";
import {
  MAX_INPUT_CHARS, MIN_MEANINGFUL_CHARS,
  type AiStatus, type ClassifyResult, type DetectedReason,
} from "./types";

export * from "./types";

export interface ClassifyOptions {
  /** Inject a client (tests). `null` forces rules-only. Default: from env. */
  llm?: LlmClient | null;
  timeoutMs?: number;
  /** Delay before the single retry. */
  retryDelayMs?: number;
  /** Asked right before an AI call; return false to skip it (e.g. rate limit reached). */
  allowAi?: () => Promise<boolean>;
}

const AI_SCORE = { high: 0.8, medium: 0.6, low: 0.35 } as const;

/** Our internal reason ids (e.g. CLAIM_ALREADY_SETTLED). Real EPFO remarks never contain them. */
const REASON_ID_RE = new RegExp(`(?<![A-Za-z0-9])(?:${kb.reasons.map((r) => r.id).join("|")})(?![A-Za-z0-9])`, "gi");

type Base = Omit<ClassifyResult, "status" | "reasons" | "possibleReasons" | "method" | "ai"> & {
  /** What rules and AI actually see: injected instructions removed. Never shown or stored. */
  analysisText: string;
};

function base(raw: string): Base {
  const masked = maskPii(raw);
  const cleaned = cleanText(masked.text);

  // 1) Anything after a fake delimiter/role tag was written to steer the model: drop it.
  const tag = masked.text.search(FAKE_TAG);
  let safe = tag >= 0 ? masked.text.slice(0, tag) : masked.text;
  // 2) Our reason ids typed into the text are an instruction, not evidence.
  const mentionsIds = (raw.match(REASON_ID_RE) ?? []).length > 0;
  safe = safe.replace(REASON_ID_RE, " ");
  // 3) Drop whole sentences that read as instructions; keep the rest of the remark.
  const kept = sentences(safe).map(cleanText).filter((x) => x && !detectInjection(x));
  const analysisText = cleanText(kept.join(" "));

  const injectionSuspected = tag >= 0 || mentionsIds || detectInjection(raw) || detectInjection(cleaned);
  return {
    flags: { injectionSuspected, pii: masked.found, hasHindi: hasDevanagari(cleaned) },
    maskedText: cleaned,
    analysisText,
    stats: { inputChars: raw.length },
  };
}

/** Validates raw LLM JSON and keeps only items whose id is in the KB and whose evidence is really in the text. */
export function validateLlmOutput(raw: unknown, maskedText: string): { reasons: DetectedReason[]; discarded: number } | null {
  const parsed = LlmOutput.safeParse(raw);
  if (!parsed.success) return null;
  const hay = loose(maskedText);
  let discarded = 0;
  const seen = new Set<string>();
  const reasons: DetectedReason[] = [];
  for (const r of parsed.data.reasons) {
    const ev = loose(r.evidence);
    const valid = reasonById.has(r.id) && ev.length >= 3 && hay.includes(ev) && !seen.has(r.id);
    if (!valid) { discarded++; continue; }
    seen.add(r.id);
    // AI results are capped at medium confidence: they always need a human glance.
    const confidence = r.confidence === "low" ? "low" : "medium";
    reasons.push({ id: r.id, confidence, score: AI_SCORE[r.confidence], source: "ai", evidence: [r.evidence.trim()] });
  }
  return { reasons, discarded };
}

async function callWithRetry(client: LlmClient, text: string, timeoutMs: number, retryDelayMs: number) {
  let lastErr: LlmError | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const raw = await Promise.race([
        client.complete(text, ctrl.signal),
        new Promise<never>((_, rej) =>
          ctrl.signal.addEventListener("abort", () => rej(new LlmError("timeout", "LLM request timed out"))),
        ),
      ]);
      const v = validateLlmOutput(raw, text);
      if (v) return v;
      lastErr = new LlmError("invalid_output", "LLM output failed validation");
    } catch (e) {
      lastErr = e instanceof LlmError ? e : new LlmError("network", "LLM call failed");
    } finally {
      clearTimeout(timer);
    }
    // A bad key or unknown model won't fix itself on retry.
    if (lastErr?.kind === "http" && lastErr.status && lastErr.status < 500) break;
    if (attempt === 0) await new Promise((r) => setTimeout(r, lastErr?.kind === "rate_limited" ? retryDelayMs * 2 : retryDelayMs));
  }
  throw lastErr ?? new LlmError("network", "LLM call failed");
}

const AI_DETAIL: Record<LlmError["kind"], string> = {
  timeout: "AI fallback timed out",
  rate_limited: "AI fallback is rate-limited",
  http: "AI fallback returned an error",
  network: "AI fallback could not be reached",
  invalid_output: "AI fallback gave an unusable answer",
};

/** Never throws. Every failure degrades to rules result or "needs review". */
export async function classify(rawInput: unknown, opts: ClassifyOptions = {}): Promise<ClassifyResult> {
  const raw = typeof rawInput === "string" ? rawInput : "";
  const { analysisText, ...b } = base(raw.slice(0, MAX_INPUT_CHARS + 1));
  const client = opts.llm === undefined ? createOpenAiCompatibleClient() : opts.llm;
  const aiOff: ClassifyResult["ai"] = client ? { status: "not_needed", provider: client.provider } : { status: "not_configured" };
  const invalid = (code: "EMPTY" | "TOO_SHORT" | "TOO_LONG", message: string): ClassifyResult => ({
    ...b, status: "invalid_input", inputIssue: { code, message }, reasons: [], possibleReasons: [], method: "rules", ai: aiOff,
  });

  if (!raw.trim()) return invalid("EMPTY", "Paste the rejection remark from the EPFO claim status to analyse it.");
  if (raw.length > MAX_INPUT_CHARS)
    return invalid("TOO_LONG", `That's ${raw.length.toLocaleString("en-IN")} characters. The limit is ${MAX_INPUT_CHARS.toLocaleString("en-IN")}. Paste just the rejection remark, or use the first ${MAX_INPUT_CHARS.toLocaleString("en-IN")} characters.`);
  const meaningful = (b.maskedText.match(/[A-Za-zऀ-ॿ]/g) ?? []).length;
  const rules = runRules(analysisText);
  // Very short text is only accepted if it is a known remark (e.g. "OK", "CLAIM ALREADY SETTLED").
  if (meaningful < MIN_MEANINGFUL_CHARS && rules.detected.length === 0)
    return invalid("TOO_SHORT", "That's too short to analyse. Paste the full rejection remark.");

  const finish = (reasons: DetectedReason[], possible: DetectedReason[], ai: ClassifyResult["ai"]): ClassifyResult => {
    const strong = reasons.filter((r) => r.confidence !== "low");
    const vagueOnly = strong.length > 0 && strong.every((r) => r.id === "UNSPECIFIED_REMARK");
    const status = strong.length && !vagueOnly ? "identified" : reasons.length || possible.length ? "needs_review" : "no_reason_found";
    return {
      ...b, status,
      reasons: status === "identified" ? strong : reasons,
      possibleReasons: status === "identified" ? [] : possible,
      method: ai.status === "used" || ai.status === "no_match" ? "rules+ai" : "rules",
      ai,
    };
  };

  // Rules were confident: done, no AI call.
  if (rules.detected.length) return finish(rules.detected, rules.possible, aiOff);

  // Nothing at all and it doesn't even look like a rejection notice: don't spend an AI call on gibberish.
  const ambiguous = rules.possible.length > 0 || rules.looksLikeRejection;
  if (!ambiguous || !client || !analysisText) return finish([], rules.possible, aiOff);
  if (opts.allowAi && !(await opts.allowAi())) {
    return finish([], rules.possible, {
      status: "unavailable", provider: client.provider,
      detail: "AI fallback paused: too many requests right now",
    });
  }

  try {
    const out = await callWithRetry(client, analysisText, opts.timeoutMs ?? 7000, opts.retryDelayMs ?? 400);
    const status: AiStatus = out.reasons.length ? "used" : "no_match";
    const confident = out.reasons.filter((r) => r.confidence !== "low");
    const lowAi = out.reasons.filter((r) => r.confidence === "low");
    const possible = [...lowAi, ...rules.possible.filter((p) => !out.reasons.some((r) => r.id === p.id))].slice(0, 3);
    return finish(confident, possible, { status, provider: client.provider, detail: out.discarded ? `${out.discarded} AI suggestion(s) discarded by validation` : undefined });
  } catch (e) {
    const kind = e instanceof LlmError ? e.kind : "network";
    const status = e instanceof LlmError && e.status ? ` (HTTP ${e.status}${e.status === 401 ? ": check the API key" : e.status === 404 || e.status === 400 ? ": check LLM_MODEL" : ""})` : "";
    return finish([], rules.possible, { status: "unavailable", provider: client.provider, detail: AI_DETAIL[kind] + status });
  }
}
