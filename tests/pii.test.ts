import { describe, expect, it } from "vitest";
import { maskKeepLast, maskPii } from "@/lib/pii/mask";

describe("maskPii", () => {
  it("masks Aadhaar with spaces and labels it from context", () => {
    const r = maskPii("Aadhaar: 2345 6789 0123");
    expect(r.text).toBe("Aadhaar: XXXX XXXX 0123");
    expect(r.found).toEqual({ aadhaar: 1 });
  });
  it("masks UAN by context", () => {
    expect(maskPii("UAN 100987654321").text).toBe("UAN XXXXXXXX4321");
    expect(maskPii("UAN 100987654321").found).toEqual({ uan: 1 });
  });
  it("unlabelled 12-digit number is still masked", () => {
    expect(maskPii("ref 123412341234 done").found).toEqual({ id_12_digit: 1 });
  });
  it("masks mobile numbers with +91 and spaces", () => {
    const r = maskPii("call +91 98765 43210 or 9123456789");
    expect(r.text).not.toMatch(/98765 43210|9123456789/);
    expect(r.found.phone).toBe(2);
  });
  it("masks bank account numbers", () => {
    expect(maskPii("A/c no 50100123456789").text).toBe("A/c no XXXXXXXXXX6789");
  });
  it("masks PAN, PF member ID and email", () => {
    const r = maskPii("PAN ABCDE1234F member MHBAN00123450000012345 mail ravi.k@example.com");
    expect(r.text).not.toMatch(/ABCDE1234F|MHBAN00123450000012345|ravi\.k@/);
    expect(r.found).toMatchObject({ pan: 1, member_id: 1, email: 1 });
  });
  it("leaves dates, amounts, IFSC and short numbers alone", () => {
    const t = "Rs 50000 on 01/02/2025, IFSC SBIN0001234, Form 19, 12 months";
    expect(maskPii(t).text).toBe(t);
    expect(maskPii(t).found).toEqual({});
  });
  it("maskKeepLast keeps separators", () => {
    expect(maskKeepLast("1234-5678-9012")).toBe("XXXX-XXXX-9012");
  });
});

describe("maskPii nearest label", () => {
  it("an account number right after an Aadhaar is labelled as a bank account", () => {
    const r = maskPii("Aadhaar 2345 6789 0123 A/c 123456789012");
    expect(r.text).toBe("Aadhaar XXXX XXXX 0123 A/c XXXXXXXX9012");
    expect(r.found).toEqual({ aadhaar: 1, bank_account: 1 });
  });
  it("UAN after an account label is still a UAN", () => {
    expect(maskPii("bank a/c holder UAN 100987654321").found).toEqual({ uan: 1 });
  });
});
