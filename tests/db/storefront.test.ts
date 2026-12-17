import { describe, expect, it } from "vitest";
import { env } from "cloudflare:test";
import type { R2Bucket } from "@cloudflare/workers-types";
import rawExport from "../../data/catalogue-export.json";
import { buildSeedStatements, normalizeCatalogue, type RawCatalogueExport } from "@/lib/catalogue";
import { variantWidthsFor } from "@/lib/images";
import { loadCatalogueFromDb } from "@/db/queries/storefront";
import { productImages, products } from "@/db/schema";
import { serveImage, IMAGE_CACHE_CONTROL } from "@/server/images";
import { IDS, seedTestData, testDb } from "../helpers";

describe("storefront D1 queries", () => {
  it("loads only active products with active categories and sorted images", async () => {
    const db = testDb();
    await seedTestData(db);
    await db.insert(productImages).values([
      {
        id: "01TEST00000000000000000IMG2",
        productId: IDS.primal,
        r2KeyBase: "products/test-primal/test-primal-02",
        width: 1240,
        height: 996,
        alt: "TEST Primal extrait de parfum",
        sortOrder: 2,
        isPrimary: false,
      },
      {
        id: "01TEST00000000000000000IMG1",
        productId: IDS.primal,
        r2KeyBase: "products/test-primal/test-primal-01",
        width: 826,
        height: 1033,
        alt: "TEST Primal extrait de parfum",
        sortOrder: 1,
        isPrimary: true,
      },
    ]);

    const catalogue = await loadCatalogueFromDb(db);
    expect(catalogue.map((product) => product.slug)).toEqual([
      "test-primal",
      "test-baron",
      "test-sold-out",
    ]);
    const primal = catalogue[0]!;
    expect(primal.category).toEqual({ id: IDS.category, name: "TEST Men", slug: "test-men" });
    expect(primal.images.map((image) => image.id)).toEqual([
      "01TEST00000000000000000IMG1",
      "01TEST00000000000000000IMG2",
    ]);
    expect(primal.season).toBeNull();
    expect(primal.sizeMl).toBeNull();
  });

  it("loads the seeded catalogue with 20 products, 40 images and real-width variants", async () => {
    const db = testDb();
    await db.delete(productImages);
    await db.delete(products);
    const statements = buildSeedStatements(
      normalizeCatalogue(rawExport as unknown as RawCatalogueExport),
    );
    for (const statement of statements) {
      await env.DB.prepare(statement).run();
    }

    const catalogue = await loadCatalogueFromDb(db);
    expect(catalogue).toHaveLength(20);
    const images = catalogue.flatMap((product) => product.images);
    expect(images).toHaveLength(40);
    for (const product of catalogue) {
      expect(product.description).not.toMatch(/Top Notes/i);
      expect(product.notesTop && product.notesHeart && product.notesBase).toBeTruthy();
      expect(product.season).not.toBeNull();
      expect(product.images.every((image) => image.width > 0 && image.height > 0)).toBe(true);
      for (const image of product.images) {
        expect(image.alt).toBe(`${product.name} extrait de parfum`);
        const widths = variantWidthsFor(image.width);
        expect(widths.at(-1)).toBe(image.width);
        expect(widths.every((width) => width <= image.width)).toBe(true);
        expect(widths.some((width) => width === 1600)).toBe(false);
      }
    }
  });
});

describe("image serving from R2", () => {
  function fakeBucket(objects: Record<string, { body: string; contentType?: string }>) {
    return {
      async get(key: string) {
        const object = objects[key];
        if (!object) return null;
        return {
          body: new Blob([object.body]).stream(),
          httpEtag: `"etag-${key}"`,
          httpMetadata: object.contentType ? { contentType: object.contentType } : undefined,
        };
      },
    } as unknown as R2Bucket;
  }

  it("serves a generated variant with immutable cache headers", async () => {
    const key = "products/baron/baron-01-1240.webp";
    const bucket = fakeBucket({ [key]: { body: "webp-bytes", contentType: "image/webp" } });
    const res = await serveImage(bucket, key);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Cache-Control")).toBe(IMAGE_CACHE_CONTROL);
    expect(res.headers.get("Cache-Control")).toContain("immutable");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(new TextDecoder().decode(await res.arrayBuffer())).toBe("webp-bytes");
  });

  it("returns 404 for missing or invalid keys without touching R2", async () => {
    const bucket = fakeBucket({});
    for (const key of [
      "products/baron/baron-01-1600.webp",
      "products/baron/../secret.webp",
      "products/baron/baron-01-800.jpg",
    ]) {
      const res = await serveImage(bucket, key);
      expect(res.status).toBe(404);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    }
  });
});
