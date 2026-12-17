import { describe, expect, it } from "vitest";
import { isValid } from "ulid";
import rawExport from "../../data/catalogue-export.json";
import {
  CATEGORIES,
  EXPECTED_CATALOGUE,
  GOVERNORATES,
  buildDiffReport,
  buildSeedSql,
  compareExportWithPlan,
  deterministicId,
  extractIntroDescription,
  normalizeCatalogue,
  parseSeasonSuitability,
  type RawCatalogueExport,
} from "@/lib/catalogue";

const data = rawExport as unknown as RawCatalogueExport;
const catalogue = normalizeCatalogue(data);

describe("catalogue export vs plan §5", () => {
  it("has 20 products across Men/Women/Unisex", () => {
    expect(EXPECTED_CATALOGUE).toHaveLength(20);
    expect(CATEGORIES.map((c) => c.slug)).toEqual(["men", "women", "unisex"]);
    expect(data.products).toHaveLength(20);
    expect(catalogue.products.filter((p) => p.categorySlug === "men")).toHaveLength(11);
    expect(catalogue.products.filter((p) => p.categorySlug === "women")).toHaveLength(6);
    expect(catalogue.products.filter((p) => p.categorySlug === "unisex")).toHaveLength(3);
  });

  it("matches plan §5 names, slugs, categories, prices and sold-out state", () => {
    const rows = compareExportWithPlan(data);
    expect(rows).toHaveLength(20);
    expect(rows.flatMap((row) => row.issues)).toEqual([]);
    expect(rows.filter((row) => row.issues.length > 0)).toHaveLength(0);
  });

  it("produces a diff report with the spelling corrections and TODO(owner) items", () => {
    const report = buildDiffReport(data, catalogue);
    expect(report).toContain("all match");
    expect(report).toContain('"Blu De chanel Exclusive" | "Bleu de Chanel Exclusive"');
    expect(report).toContain('"Invectus" | "Invictus"');
    expect(report).toContain("Bonita (`bonita`) | — (missing)");
    expect(report).toContain("TODO(owner)");
    expect(report).toContain("0 for sold out (Cocaya, BonBon, Luliva)");
  });
});

describe("normalizeCatalogue", () => {
  it("converts prices to integer piasters and matches the export", () => {
    const rawBySlug = new Map(data.products.map((p) => [p.slug, p]));
    for (const product of catalogue.products) {
      const raw = rawBySlug.get(product.slug);
      expect(raw).toBeDefined();
      expect(Number.isInteger(product.price)).toBe(true);
      expect(product.price).toBe(raw!.regular_price_egp * 100);
      if (raw!.sale_price_egp === null) {
        expect(product.salePrice).toBeNull();
      } else {
        expect(product.salePrice).toBe(raw!.sale_price_egp * 100);
        expect(product.salePrice!).toBeLessThan(product.price);
      }
      expect(product.stock).toBe(raw!.stock_status === "sold_out" ? 0 : 10);
      expect(product.isActive).toBe(true);
      expect(product.isFeatured).toBe(false);
      expect(product.sizeMl).toBeNull();
    }
  });

  it("uses reviewed §5 inspired-by values, with Bonita empty (TODO(owner))", () => {
    const bySlug = new Map(catalogue.products.map((p) => [p.slug, p]));
    expect(bySlug.get("sky")?.inspiredBy).toBe("Bleu de Chanel Exclusive");
    expect(bySlug.get("vim")?.inspiredBy).toBe("Invictus");
    expect(bySlug.get("limora")?.inspiredBy).toBe("Erba Pura");
    expect(bySlug.get("bonita")?.inspiredBy).toBe("");
    expect(bySlug.get("baron")?.inspiredBy).toBe("Marbert Man");
  });

  it("stores intro description, notes and season suitability separately", () => {
    for (const product of catalogue.products) {
      expect(product.description.length).toBeGreaterThan(20);
      expect(product.description).not.toContain("Top Notes");
      expect(product.description).not.toContain("Season Suitability");
      expect(product.description).not.toMatch(/\s{2,}/);
      expect(product.notesTop).toBeTruthy();
      expect(product.notesHeart).toBeTruthy();
      expect(product.notesBase).toBeTruthy();
      expect(product.season).not.toBeNull();
      expect(Object.keys(product.season!).sort()).toEqual(["autumn", "spring", "summer", "winter"]);
      expect(JSON.parse(product.seasonJson!)).toEqual(product.season);
    }
  });

  it("builds two ordered image rows per product with R2 key bases and alt text", () => {
    expect(catalogue.products.flatMap((p) => p.images)).toHaveLength(40);
    for (const product of catalogue.products) {
      expect(product.images).toHaveLength(2);
      expect(product.images.map((i) => i.sortOrder)).toEqual([1, 2]);
      expect(product.images.map((i) => i.isPrimary)).toEqual([true, false]);
      for (const image of product.images) {
        expect(image.r2KeyBase).toMatch(
          new RegExp(`^products/${product.slug}/${product.slug}-0[12]$`),
        );
        expect(image.alt).toBe(`${product.name} extrait de parfum`);
        expect(image.width).toBeGreaterThan(0);
        expect(image.height).toBeGreaterThan(0);
      }
    }
  });

  it("seeds all 27 governorates with null fee", () => {
    expect(GOVERNORATES).toHaveLength(27);
    expect(new Set(GOVERNORATES).size).toBe(27);
    expect(catalogue.shippingZones).toHaveLength(27);
    expect(catalogue.shippingZones.every((z) => z.fee === null && z.isActive)).toBe(true);
    expect(GOVERNORATES).toEqual(
      expect.arrayContaining(["Cairo", "Giza", "Alexandria", "Aswan", "North Sinai", "Matrouh"]),
    );
  });

  it("generates stable, unique, valid ULIDs", () => {
    const ids = [
      ...catalogue.categories.map((c) => c.id),
      ...catalogue.products.map((p) => p.id),
      ...catalogue.products.flatMap((p) => p.images.map((i) => i.id)),
      ...catalogue.shippingZones.map((z) => z.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => isValid(id))).toBe(true);
    expect(deterministicId("product", "baron")).toBe(catalogue.products[0]!.id);
  });

  it("builds repeatable seed SQL with categories, products, images and zones", () => {
    const sql = buildSeedSql(catalogue);
    expect(sql).toContain("INSERT INTO categories");
    expect(sql).toContain("INSERT INTO products");
    expect(sql).toContain("INSERT INTO product_images");
    expect(sql).toContain("INSERT INTO shipping_zones");
    expect(sql).toContain("'order_number', 1000");
    expect(sql).toContain("'KUKO ALMA'");
    expect(sql).toContain("products/baron/baron-01");
    expect(sql).not.toContain("BEGIN");
    expect(buildSeedSql(catalogue)).toBe(sql);
  });
});

describe("catalogue helpers", () => {
  it("parses season suitability percentages", () => {
    expect(parseSeasonSuitability("🍂 Autumn90% ❄️ Winter85% 🌸 Spring60% ☀️ Summer40%")).toEqual({
      spring: 60,
      summer: 40,
      autumn: 90,
      winter: 85,
    });
    expect(parseSeasonSuitability("Autumn90%")).toBeNull();
    expect(parseSeasonSuitability(null)).toBeNull();
  });

  it("extracts and tidies the intro description", () => {
    expect(
      extractIntroDescription("Warm vanilla.\n\n✨ Top Notes\n\nVanilla\n\n🌿 Base Notes\n\nMusk"),
    ).toBe("Warm vanilla.");
    expect(extractIntroDescription("Line one\n\nline two")).toBe("Line one line two");
  });
});
