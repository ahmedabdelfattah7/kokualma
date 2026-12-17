import { describe, expect, it } from "vitest";
import { egpToPiasters, formatEGP } from "@/lib/money";

describe("money", () => {
  it("converts EGP to integer piasters", () => {
    expect(egpToPiasters(750)).toBe(75000);
    expect(egpToPiasters(19.99)).toBe(1999);
  });

  it("formats whole and fractional piasters", () => {
    expect(formatEGP(75000)).toBe("EGP 750");
    expect(formatEGP(75550)).toBe("EGP 755.50");
    expect(formatEGP(1234500)).toBe("EGP 12,345");
    expect(formatEGP(0)).toBe("EGP 0");
    expect(formatEGP(-5000)).toBe("-EGP 50");
  });

  it("rejects non-integer piasters", () => {
    expect(() => formatEGP(10.5)).toThrow(RangeError);
  });
});
