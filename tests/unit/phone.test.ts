import { describe, expect, it } from "vitest";
import { normalizeEgyptianPhone } from "@/lib/phone";

describe("normalizeEgyptianPhone", () => {
  it.each([
    ["01012345678", "+201012345678"],
    ["01112345678", "+201112345678"],
    ["01212345678", "+201212345678"],
    ["01512345678", "+201512345678"],
    ["+20 101 234 5678", "+201012345678"],
    ["+201012345678", "+201012345678"],
    ["00201012345678", "+201012345678"],
    ["0101 234-5678", "+201012345678"],
    ["٠١٠١٢٣٤٥٦٧٨", "+201012345678"],
    ["٠١٠ ١٢٣٤ ٥٦٧٨", "+201012345678"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeEgyptianPhone(input)).toBe(expected);
  });

  it.each([
    "",
    "0101234567", // too short
    "010123456789", // too long
    "01312345678", // 013 is not an Egyptian mobile prefix
    "02012345678", // landline style
    "+2010123456789",
    "01012345678abc",
    "++201012345678",
  ])("rejects %s", (input) => {
    expect(normalizeEgyptianPhone(input)).toBeNull();
  });
});
