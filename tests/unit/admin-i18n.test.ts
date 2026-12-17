import { describe, expect, it } from "vitest";
import { AR, translator } from "@/lib/admin-i18n";
import { AREAS } from "@/lib/areas";
import { GOVERNORATES } from "@/lib/catalogue";
import { ORDER_STATUSES } from "@/db/schema";
import { PAYMENT_LABELS } from "@/lib/payment";

const sources = import.meta.glob(
  [
    "../../src/app/admin/**/*.tsx",
    "../../src/components/admin/*.tsx",
    "../../src/lib/admin-i18n.ts",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

describe("Arabic dashboard", () => {
  it("has a translation for every phrase the dashboard shows", () => {
    const used = Object.values(sources).flatMap((code) =>
      [...code.matchAll(/\bt\("([^"]+)"\)/g)].map((match) => match[1]!),
    );
    expect(used.length).toBeGreaterThan(50);
    const all = [...used, ...ORDER_STATUSES, ...Object.values(PAYMENT_LABELS)];
    expect(all.filter((phrase) => !AR[phrase])).toEqual([]);
  });

  it("keeps English as written", () => {
    expect(translator("en")("Orders")).toBe("Orders");
    expect(translator("ar")("Orders")).toBe("الطلبات");
  });

  it("puts every governorate in exactly one price area", () => {
    expect(Object.values(AREAS).flat().sort()).toEqual([...GOVERNORATES].sort());
  });
});
