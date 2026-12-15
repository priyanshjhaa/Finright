/**
 * PII masking. Runs on every piece of pasted text BEFORE it is classified, displayed,
 * stored, logged or sent to an LLM. Keeps the last 4 characters so experts can still
 * tell records apart.
 */
export type PiiType = "aadhaar" | "uan" | "id_12_digit" | "member_id" | "pan" | "phone" | "bank_account" | "email";

export interface MaskResult {
  text: string;
  found: Partial<Record<PiiType, number>>;
}

/** Replace every digit/letter except the last `keep` alphanumerics with X, preserving separators. */
export function maskKeepLast(value: string, keep = 4): string {
  const alnumCount = (value.match(/[A-Za-z0-9]/g) ?? []).length;
  let seen = 0;
  return value.replace(/[A-Za-z0-9]/g, (ch) => (++seen > alnumCount - keep ? ch : "X"));
}

function contextBefore(text: string, index: number, window = 24) {
  return text.slice(Math.max(0, index - window), index).toLowerCase();
}

export function maskPii(input: string): MaskResult {
  const found: MaskResult["found"] = {};
  const bump = (t: PiiType) => (found[t] = (found[t] ?? 0) + 1);
  let text = input;

  // Email: keep first char + domain.
  text = text.replace(/\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, (_m, first, domain) => {
    bump("email");
    return `${first}***@${domain}`;
  });

  // PF member ID, e.g. MHBAN00123450000012345 (state+office code letters, then digits).
  text = text.replace(/\b[A-Za-z]{5}\d{10,17}\b/g, (m) => {
    bump("member_id");
    return maskKeepLast(m);
  });

  // PAN: ABCDE1234F
  text = text.replace(/\b[A-Za-z]{5}\d{4}[A-Za-z]\b/g, (m) => {
    bump("pan");
    return maskKeepLast(m);
  });

  // 12-digit numbers: Aadhaar (often 4-4-4) or UAN. Decide by nearby label.
  text = text.replace(/(?<![\dX])\d{4}[ -]?\d{4}[ -]?\d{4}(?![\dX])/g, (m, offset: number, whole: string) => {
    const ctx = contextBefore(whole, offset);
    // The label closest to the number wins ("Aadhaar 2345 6789 0123 A/c 123456789012" -> the second is a bank account).
    const labels: [PiiType, RegExp][] = [
      ["uan", /uan/g],
      ["aadhaar", /aa?dh?aa?r|आधार/g],
      ["bank_account", /a\/c|\bac(?:c|ct)?\b|account|khata|खाता|bank/g],
    ];
    let type: PiiType = "id_12_digit";
    let best = -1;
    for (const [t, re] of labels) {
      for (const m of ctx.matchAll(re)) if (m.index! > best) { best = m.index!; type = t; }
    }
    bump(type);
    return maskKeepLast(m);
  });

  // Indian mobile numbers, with optional +91 / 0 prefix.
  text = text.replace(/(?<![\dX])(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}(?![\dX])/g, (m) => {
    bump("phone");
    return maskKeepLast(m);
  });

  // Remaining long digit runs: bank account numbers (9–18 digits).
  text = text.replace(/(?<![\dX])\d{9,18}(?![\dX])/g, (m) => {
    bump("bank_account");
    return maskKeepLast(m);
  });

  return { text, found };
}

export const PII_LABEL: Record<PiiType, string> = {
  aadhaar: "Aadhaar",
  uan: "UAN",
  id_12_digit: "12-digit ID (Aadhaar/UAN)",
  member_id: "PF member ID",
  pan: "PAN",
  phone: "Phone",
  bank_account: "Bank account",
  email: "Email",
};
