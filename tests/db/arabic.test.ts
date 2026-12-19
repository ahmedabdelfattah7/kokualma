import { beforeEach, describe, expect, it } from "vitest";
import { env } from "cloudflare:test";
import { eq } from "drizzle-orm";
import { categories, products } from "@/db/schema";
import { loadCatalogueFromDb } from "@/db/queries/storefront";
import { searchAndSort } from "@/lib/shop";
import { createApp } from "@/server/app";
import { quoteCart } from "@/server/services/quote";
import { localizeProducts } from "@/server/storefront";
import { IDS, seedTestData, testDb } from "../helpers";

const db = testDb();
const name = "برايمال تجريبي";

beforeEach(async () => {
  await seedTestData(db);
  await db.update(products).set({ nameAr: name }).where(eq(products.id, IDS.primal));
});

describe("Arabic catalogue", () => {
  it("shows Arabic text where entered and English elsewhere, searchable in both", async () => {
    const shown = localizeProducts(await loadCatalogueFromDb(db), "ar");
    expect(shown.find((p) => p.id === IDS.primal)!.name).toBe(name);
    expect(shown.find((p) => p.id === IDS.baron)!.name).toBe("TEST Baron");
    expect(shown[0]!.category.name).toBe("TEST Men");
    for (const query of ["برايمال", "test primal"]) {
      expect(searchAndSort(shown, query, "featured").map((p) => p.id)).toEqual([IDS.primal]);
    }
  });

  it("names cart lines in the shopper's language without changing prices", async () => {
    const items = [{ productId: IDS.primal, quantity: 1 }];
    const english = await quoteCart(db, { items, couponCode: undefined });
    const arabic = await quoteCart(db, { items, couponCode: undefined, locale: "ar" });
    if ("error" in english || "error" in arabic) throw new Error("quote failed");
    expect(english.lines[0]!.name).toBe("TEST Primal");
    expect(arabic.lines[0]!.name).toBe(name);
    expect(arabic.subtotal).toBe(english.subtotal);
  });

  it("saves both languages from the dashboard", async () => {
    const app = createApp();
    const save = (body: object) =>
      app.fetch(
        new Request(`http://localhost/api/admin/categories/${IDS.category}`, {
          method: "PUT",
          headers: { "content-type": "application/json", origin: "http://localhost" },
          body: JSON.stringify(body),
        }),
        { DB: env.DB, APP_ENV: "local", ADMIN_LOCAL_BYPASS: "true" } as unknown as CloudflareEnv,
      );
    const row = async () =>
      (await db.select().from(categories).where(eq(categories.id, IDS.category)))[0]!;
    const fields = { name: "TEST Men", slug: "test-men", sortOrder: "1", isActive: "on" };

    expect((await save({ ...fields, nameAr: "رجالي تجريبي" })).status).toBe(200);
    expect((await row()).nameAr).toBe("رجالي تجريبي");
    // Left out keeps the Arabic text; sent empty clears it.
    expect((await save(fields)).status).toBe(200);
    expect((await row()).nameAr).toBe("رجالي تجريبي");
    expect((await save({ ...fields, nameAr: "  " })).status).toBe(200);
    expect((await row()).nameAr).toBeNull();
  });
});
