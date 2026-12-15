import { createHash, createHmac } from "node:crypto";
import { loose } from "@/lib/classifier/normalize";

/** "Ravi Kumar Sharma" -> "R*** K**** S*****". Keeps initials so experts can still tell cases apart. */
export function maskName(name: string): string {
  return name
    .normalize("NFKC")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const chars = [...w];
      return chars[0].toUpperCase() + "*".repeat(Math.max(2, chars.length - 1));
    })
    .join(" ");
}

export function normalizeUan(uan: string): string | null {
  const digits = uan.replace(/\D/g, "");
  return digits.length === 12 ? digits : null;
}

export function maskUan(digits: string): string {
  return "XXXXXXXX" + digits.slice(-4);
}

function secret() {
  const s = process.env.UAN_HASH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("UAN_HASH_SECRET must be set in production");
  return s || "dev-only-uan-secret";
}

export function hashUan(digits: string): string {
  return createHmac("sha256", secret()).update(digits).digest("hex");
}

/** Same remark pasted with different spacing/case/formatting hashes the same. */
export function hashRejection(maskedCleanText: string): string {
  return createHash("sha256").update(loose(maskedCleanText)).digest("hex");
}
