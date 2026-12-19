import { describe, expect, it } from "vitest";
import { alternates, localeHref, stripLocale, translator } from "@/lib/i18n";
import { AR } from "@/lib/store-i18n";
import { PAYMENT_LABELS } from "@/lib/payment";
import { SEASONS } from "@/lib/storefront";
import { formatEGP } from "@/lib/money";
import { CATEGORY_NAMES_AR, GOVERNORATE_NAMES_AR, PRODUCTS_AR } from "@/lib/catalogue-ar";
import { EXPECTED_CATALOGUE, GOVERNORATES } from "@/lib/catalogue";

const sources = import.meta.glob(
  ["../../src/app/\\[locale\\]/**/*.tsx", "../../src/components/store/*.{ts,tsx}"],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const serverSources = import.meta.glob(
  [
    "../../src/server/services/{checkout,quote,protect}.ts",
    "../../src/server/routes/{checkout,forms}.ts",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

describe("Arabic shop", () => {
  it("has a translation for every phrase the shop pages show", () => {
    const used = Object.values(sources).flatMap((code) =>
      [...code.matchAll(/(?<![\w.])t\(\s*"((?:[^"\\]|\\.)*)"/g)].map((match) => match[1]!),
    );
    expect(used.length).toBeGreaterThan(150);
    const all = [...used, ...Object.values(PAYMENT_LABELS), ...SEASONS.map((s) => s.label)];
    expect(all.filter((phrase) => !AR[phrase])).toEqual([]);
  });

  it("has a translation for every message the server can send a shopper", () => {
    const sentences = Object.values(serverSources).flatMap((code) =>
      [...code.matchAll(/"([A-Z][^"]*\s[^"]*\.)"/g)].map((match) => match[1]!),
    );
    expect(sentences.length).toBeGreaterThan(10);
    const internal = ["Request body must be valid JSON.", "Request body is too large."];
    expect(sentences.filter((s) => !AR[s] && !internal.includes(s))).toEqual([]);
  });

  it("has Arabic for every seeded category, product and governorate", () => {
    expect(EXPECTED_CATALOGUE.filter((p) => !PRODUCTS_AR[p.slug])).toEqual([]);
    expect(Object.keys(CATEGORY_NAMES_AR)).toEqual(["men", "women", "unisex"]);
    expect(GOVERNORATES.filter((g) => !GOVERNORATE_NAMES_AR[g])).toEqual([]);
  });

  it("puts Arabic under /ar and leaves English addresses unchanged", () => {
    expect(localeHref("en", "/shop")).toBe("/shop");
    expect(localeHref("ar", "/shop")).toBe("/ar/shop");
    expect(localeHref("ar", "/")).toBe("/ar");
    expect(stripLocale("/ar/shop/men")).toBe("/shop/men");
    expect(stripLocale("/en")).toBe("/");
    expect(stripLocale("/army")).toBe("/army");
    expect(alternates("ar", "/faq").canonical).toBe("/ar/faq");
  });

  it("fills placeholders and formats money", () => {
    expect(translator("en")("Only {n} left.", { n: 2 })).toBe("Only 2 left.");
    expect(translator("ar")("Only {n} left.", { n: 2 })).toBe("متبقٍ 2 فقط.");
    expect(formatEGP(75000, "ar")).toBe("750 ج.م");
    expect(formatEGP(75000)).toBe("EGP 750");
  });
});
