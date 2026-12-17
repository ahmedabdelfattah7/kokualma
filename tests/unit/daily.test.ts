import { describe, expect, it } from "vitest";
import { dailyTotals } from "@/lib/daily";

describe("dailyTotals", () => {
  it("buckets by Cairo day and keeps empty days", () => {
    const now = Date.parse("2026-12-17T20:00:00Z");
    const days = dailyTotals(
      [
        // 22:30 UTC on the 15th is already the 16th in Cairo.
        { createdAt: Date.parse("2026-12-15T22:30:00Z"), total: 100 },
        { createdAt: Date.parse("2026-12-17T10:00:00Z"), total: 50 },
        { createdAt: Date.parse("2026-11-01T10:00:00Z"), total: 999 },
      ],
      now,
      3,
    );
    expect(days).toEqual([
      { day: "2026-12-15", count: 0, total: 0 },
      { day: "2026-12-16", count: 1, total: 100 },
      { day: "2026-12-17", count: 1, total: 50 },
    ]);
  });
});
