import { describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { env } from "cloudflare:test";
import rawExport from "../../data/catalogue-export.json";
import { buildSeedStatements, normalizeCatalogue, type RawCatalogueExport } from "@/lib/catalogue";
import { createDb } from "@/db";
import {
  categories,
  counters,
  productImages,
  products,
  settings,
  shippingZones,
} from "@/db/schema";

const data = rawExport as unknown as RawCatalogueExport;
const catalogue = normalizeCatalogue(data);
const seedStatements = buildSeedStatements(catalogue);

async function applySeed(): Promise<void> {
  // D1's exec() is line-based, so run each generated statement individually.
  for (const statement of seedStatements) {
    await env.DB.prepare(statement).run();
  }
}

describe("Phase 1 catalogue seed SQL on D1", () => {
  it("from an empty migrated database gives 20 products, 40 images and 27 governorates", async () => {
    await applySeed();
    const db = createDb(env.DB);

    const categoryRows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
    expect(categoryRows.map((c) => [c.name, c.slug])).toEqual([
      ["Men", "men"],
      ["Women", "women"],
      ["Unisex", "unisex"],
    ]);

    const productRows = await db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        categoryId: products.categoryId,
        inspiredBy: products.inspiredBy,
        description: products.description,
        notesTop: products.notesTop,
        notesHeart: products.notesHeart,
        notesBase: products.notesBase,
        seasonJson: products.seasonJson,
        sizeMl: products.sizeMl,
        price: products.price,
        salePrice: products.salePrice,
        stock: products.stock,
        isFeatured: products.isFeatured,
        isActive: products.isActive,
      })
      .from(products)
      .orderBy(asc(products.sortOrder));
    expect(productRows).toHaveLength(20);

    const rawBySlug = new Map(data.products.map((p) => [p.slug, p]));
    const categorySlugById = new Map(categoryRows.map((c) => [c.id, c.slug]));
    for (const row of productRows) {
      const raw = rawBySlug.get(row.slug);
      expect(raw).toBeDefined();
      expect(row.price).toBe(raw!.regular_price_egp * 100);
      expect(row.salePrice).toBe(raw!.sale_price_egp === null ? null : raw!.sale_price_egp * 100);
      expect(row.stock).toBe(raw!.stock_status === "sold_out" ? 0 : 10);
      expect(row.isActive).toBe(true);
      expect(row.isFeatured).toBe(false);
      expect(row.sizeMl).toBeNull();
      expect(row.description.length).toBeGreaterThan(20);
      expect(row.notesTop && row.notesHeart && row.notesBase).toBeTruthy();
      expect(JSON.parse(row.seasonJson!)).toHaveProperty("winter");
      const expectedCategory = raw!.category.toLowerCase();
      expect(categorySlugById.get(row.categoryId)).toBe(expectedCategory);
    }

    const bySlug = new Map(productRows.map((p) => [p.slug, p]));
    expect(bySlug.get("sky")?.inspiredBy).toBe("Bleu de Chanel Exclusive");
    expect(bySlug.get("vim")?.inspiredBy).toBe("Invictus");
    expect(bySlug.get("bonita")?.inspiredBy).toBe("");
    expect(bySlug.get("cocaya")?.stock).toBe(0);
    expect(bySlug.get("baron")?.stock).toBe(10);

    const imageRows = await db.select().from(productImages);
    expect(imageRows).toHaveLength(40);
    const baron = bySlug.get("baron")!;
    const baronImages = imageRows
      .filter((image) => image.productId === baron.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    expect(baronImages.map((i) => [i.r2KeyBase, i.isPrimary, i.alt])).toEqual([
      ["products/baron/baron-01", true, "Baron extrait de parfum"],
      ["products/baron/baron-02", false, "Baron extrait de parfum"],
    ]);

    const zoneRows = await db.select().from(shippingZones).orderBy(asc(shippingZones.governorate));
    expect(zoneRows).toHaveLength(27);
    expect(zoneRows.every((zone) => zone.fee === null && zone.isActive)).toBe(true);
    expect(new Set(zoneRows.map((z) => z.governorate)).size).toBe(27);

    const counterRows = await db.select().from(counters).where(eq(counters.name, "order_number"));
    expect(counterRows).toEqual([{ name: "order_number", value: 1000 }]);

    const settingRows = await db.select().from(settings);
    expect(settingRows.map((s) => [s.key, s.value])).toEqual([["store_name", "KUKO ALMA"]]);
  });

  it("is repeatable: running the seed SQL again leaves the same counts", async () => {
    await applySeed();
    await applySeed();
    const db = createDb(env.DB);
    expect(await db.select({ id: products.id }).from(products)).toHaveLength(20);
    expect(await db.select({ id: productImages.id }).from(productImages)).toHaveLength(40);
    expect(await db.select({ id: shippingZones.id }).from(shippingZones)).toHaveLength(27);
    expect(await db.select({ id: categories.id }).from(categories)).toHaveLength(3);
  });
});
