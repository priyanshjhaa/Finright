/** Optimal-string-alignment distance (Damerau–Levenshtein with adjacent transpositions), with early exit. */
export function osaDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2 = new Array(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
  }
  return prev[b.length];
}

/** Typo budget by word length: short words must match exactly. */
export function typoBudget(word: string): number {
  if (/\d/.test(word) || word.length <= 3) return 0;
  if (word.length <= 5) return 1;
  return 2;
}

/** Returns 0 for exact, 1 for fuzzy match, -1 for no match. */
export function tokenMatch(textTok: string, phraseTok: string): number {
  if (textTok === phraseTok) return 0;
  const budget = typoBudget(phraseTok);
  if (budget === 0) return -1;
  // first letter must agree — cuts most false positives ("name" vs "same")
  if (textTok[0] !== phraseTok[0]) return -1;
  return osaDistance(textTok, phraseTok, budget) <= budget ? 1 : -1;
}
