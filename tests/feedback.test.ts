import { describe, expect, it } from "vitest";
import { verdictOf } from "@/lib/feedback/verdict";

describe("verdictOf", () => {
  it.each([
    [["NAME_MISMATCH"], ["NAME_MISMATCH"], "correct"],
    [["A", "B"], ["B", "A"], "correct"],
    [[], [], "correct"],
    [["DOB_MISMATCH"], ["NAME_MISMATCH", "DOB_MISMATCH"], "partly"],
    [["A", "B"], ["A"], "partly"],
    [["A"], ["B"], "wrong"],
    [["A"], [], "wrong"],
    [[], ["A"], "missed"],
  ] as const)("%j vs %j -> %s", (predicted, correct, want) => {
    expect(verdictOf([...predicted], [...correct])).toBe(want);
  });
  it("ignores duplicates", () => {
    expect(verdictOf(["A", "A"], ["A"])).toBe("correct");
  });
});
