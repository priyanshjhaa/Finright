/** How an expert's answer compares with what the decoder said. */
export type Verdict = "correct" | "partly" | "wrong" | "missed";

export const VERDICT_LABEL: Record<Verdict, string> = {
  correct: "Right",
  partly: "Partly right",
  wrong: "Wrong",
  missed: "Missed",
};

/**
 * - correct: same reasons (or both found nothing)
 * - partly:  some overlap
 * - wrong:   decoder named reasons, none of them right
 * - missed:  decoder named nothing, the expert knows the reason
 */
export function verdictOf(predicted: string[], correct: string[]): Verdict {
  const p = new Set(predicted);
  const c = new Set(correct);
  if (p.size === 0) return c.size === 0 ? "correct" : "missed";
  const overlap = [...p].filter((x) => c.has(x)).length;
  if (overlap === p.size && overlap === c.size) return "correct";
  return overlap > 0 ? "partly" : "wrong";
}
