import { and, asc, eq, inArray } from "drizzle-orm";
import { Hono, type Context } from "hono";
import type { z } from "zod";
import { createDb, type Database } from "@/db";
import {
  categories,
  coupons,
  orders,
  productImages,
  products,
  settings,
  shippingZones,
} from "@/db/schema";
import { AREAS } from "@/lib/areas";
import { newId } from "@/lib/ids";
import { imageObjectKey, variantWidthsFor } from "@/lib/images";
import {
  areaFeesSchema,
  categorySchema,
  couponSchema,
  noteSchema,
  productSchema,
  settingsSchema,
  statusSchema,
  zoneSchema,
} from "@/lib/schemas/admin";
import { getAdminEmail } from "../auth/access";
import { resendOrderEmails } from "../email";
import { audit } from "../services/audit";
import { changeOrderStatus } from "../services/orders";
import type { AppEnv } from "./checkout";

type AdminEnv = AppEnv & { Variables: { email: string; db: Database } };
type Ctx = Context<AdminEnv>;

const MAX_IMAGE_BYTES = 1_500_000;
const MAX_IMAGE_WIDTH = 1600;

export interface AdminDeps {
  revalidateProducts?: () => void | Promise<void>;
}

const fail = (c: Ctx, status: 400 | 403 | 404 | 409, code: string) =>
  c.json({ error: { code, message: code } }, status);

async function read<T extends z.ZodType>(c: Ctx, schema: T): Promise<z.infer<T> | null> {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}

const isDuplicate = (err: unknown) => {
  const e = err as Error & { cause?: Error };
  return /UNIQUE constraint failed/i.test(`${e?.message} ${e?.cause?.message}`);
};

/** WebP, or JPEG for browsers that cannot encode WebP. */
function imageType(bytes: Uint8Array): "image/webp" | "image/jpeg" | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

export function createAdminRoutes(deps: AdminDeps = {}) {
  const admin = new Hono<AdminEnv>();
  const refresh = async () => {
    try {
      await deps.revalidateProducts?.();
    } catch {
      console.error("revalidate_failed");
    }
  };

  admin.use("*", async (c, next) => {
    const host = c.req.header("host") ?? new URL(c.req.url).host;
    const email = await getAdminEmail(c.env, {
      token: c.req.header("cf-access-jwt-assertion"),
      host,
    });
    if (!email) return fail(c, 403, "FORBIDDEN");
    if (c.req.method !== "GET") {
      // Blocks other sites from making the signed-in browser change data.
      const origin = c.req.header("origin");
      if (!origin || URL.parse(origin)?.host !== host) return fail(c, 403, "FORBIDDEN");
    }
    c.set("email", email);
    c.set("db", createDb(c.env.DB));
    await next();
  });

  admin.patch("/orders/:id/status", async (c) => {
    const data = await read(c, statusSchema);
    if (!data) return fail(c, 400, "INVALID");
    const result = await changeOrderStatus(
      c.var.db,
      c.req.param("id"),
      data.from,
      data.to,
      c.var.email,
    );
    if (!result.ok) return fail(c, result.code === "NOT_FOUND" ? 404 : 409, result.code);
    if (result.restocked) await refresh();
    return c.json({ ok: true });
  });

  admin.patch("/orders/:id/note", async (c) => {
    const data = await read(c, noteSchema);
    if (!data) return fail(c, 400, "INVALID");
    await c.var.db
      .update(orders)
      .set({ internalNote: data.internalNote, updatedAt: Date.now() })
      .where(eq(orders.id, c.req.param("id")));
    return c.json({ ok: true });
  });

  admin.post("/orders/:id/resend", async (c) => {
    const result = await resendOrderEmails(c.var.db, c.env, c.req.param("id"));
    await audit(c.var.db, c.var.email, "order.resend_email", "order", c.req.param("id"));
    return result.ok ? c.json({ ok: true }) : fail(c, 409, "EMAIL_FAILED");
  });

  admin.put("/shipping/areas", async (c) => {
    const data = await read(c, areaFeesSchema);
    if (!data) return fail(c, 400, "INVALID");
    for (const [area, fee] of Object.entries(data)) {
      // An empty box leaves that area unchanged.
      if (fee === null) continue;
      await c.var.db
        .update(shippingZones)
        .set({ fee })
        .where(inArray(shippingZones.governorate, [...AREAS[area as keyof typeof AREAS]]));
    }
    await audit(c.var.db, c.var.email, "shipping.areas", "shipping", "areas", data);
    return c.json({ ok: true });
  });

  admin.put("/shipping/:id", async (c) => {
    const data = await read(c, zoneSchema);
    if (!data) return fail(c, 400, "INVALID");
    await c.var.db
      .update(shippingZones)
      .set(data)
      .where(eq(shippingZones.id, c.req.param("id")));
    await audit(c.var.db, c.var.email, "shipping.zone", "shipping", c.req.param("id"), data);
    return c.json({ ok: true });
  });

  admin.post("/coupons", async (c) => {
    const data = await read(c, couponSchema);
    if (!data) return fail(c, 400, "INVALID");
    const { expiresOn, ...rest } = data;
    const now = Date.now();
    const id = newId(now);
    try {
      await c.var.db.insert(coupons).values({
        id,
        ...rest,
        // Fixed discounts are typed in EGP and stored in piasters.
        value: data.type === "fixed" ? data.value * 100 : data.value,
        // Valid through the end of that day in Cairo (UTC+2 or +3).
        expiresAt: expiresOn ? Date.parse(`${expiresOn}T23:59:59+02:00`) : null,
        createdAt: now,
        updatedAt: now,
      });
    } catch (err) {
      if (isDuplicate(err)) return fail(c, 409, "DUPLICATE");
      throw err;
    }
    await audit(c.var.db, c.var.email, "coupon.create", "coupon", id, { code: data.code });
    return c.json({ ok: true, id }, 201);
  });

  admin.post("/coupons/:id/toggle", async (c) => {
    const id = c.req.param("id");
    const row = (await c.var.db.select().from(coupons).where(eq(coupons.id, id)))[0];
    if (!row) return fail(c, 404, "NOT_FOUND");
    await c.var.db
      .update(coupons)
      .set({ isActive: !row.isActive, updatedAt: Date.now() })
      .where(eq(coupons.id, id));
    await audit(c.var.db, c.var.email, "coupon.toggle", "coupon", id, { active: !row.isActive });
    return c.json({ ok: true });
  });

  admin.put("/settings", async (c) => {
    const data = await read(c, settingsSchema);
    if (!data) return fail(c, 400, "INVALID");
    const now = Date.now();
    for (const [key, value] of Object.entries(data)) {
      if (value === null || value === "") {
        await c.var.db.delete(settings).where(eq(settings.key, key));
        continue;
      }
      await c.var.db
        .insert(settings)
        .values({ key, value: String(value), updatedAt: now })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: String(value), updatedAt: now },
        });
    }
    await audit(c.var.db, c.var.email, "settings.update", "settings", "store", data);
    return c.json({ ok: true });
  });

  async function saveCategory(c: Ctx, id: string | null) {
    const data = await read(c, categorySchema);
    if (!data) return fail(c, 400, "INVALID");
    const now = Date.now();
    const categoryId = id ?? newId(now);
    try {
      if (id) {
        await c.var.db
          .update(categories)
          .set({ ...data, updatedAt: now })
          .where(eq(categories.id, id));
      } else {
        await c.var.db
          .insert(categories)
          .values({ id: categoryId, ...data, createdAt: now, updatedAt: now });
      }
    } catch (err) {
      if (isDuplicate(err)) return fail(c, 409, "DUPLICATE");
      throw err;
    }
    await audit(c.var.db, c.var.email, "category.save", "category", categoryId, data);
    await refresh();
    return c.json({ ok: true, id: categoryId });
  }
  admin.post("/categories", (c) => saveCategory(c, null));
  admin.put("/categories/:id", (c) => saveCategory(c, c.req.param("id")));

  admin.delete("/categories/:id", async (c) => {
    const id = c.req.param("id");
    const used = await c.var.db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.categoryId, id))
      .limit(1);
    if (used.length > 0) return fail(c, 409, "NOT_EMPTY");
    await c.var.db.delete(categories).where(eq(categories.id, id));
    await audit(c.var.db, c.var.email, "category.delete", "category", id);
    await refresh();
    return c.json({ ok: true });
  });

  async function saveProduct(c: Ctx, id: string | null) {
    const data = await read(c, productSchema);
    if (!data) return fail(c, 400, "INVALID");
    const { spring, summer, autumn, winter, updatedAt, ...fields } = data;
    const seasons = { spring, summer, autumn, winter };
    const seasonJson = Object.values(seasons).every((v) => v !== null)
      ? JSON.stringify(seasons)
      : null;
    const now = Date.now();
    const productId = id ?? newId(now);
    try {
      if (id) {
        // Refuses to overwrite stock sold since the form was opened.
        const changed = await c.var.db
          .update(products)
          .set({ ...fields, seasonJson, updatedAt: now })
          .where(and(eq(products.id, id), eq(products.updatedAt, updatedAt ?? -1)))
          .returning({ id: products.id });
        if (changed.length === 0) return fail(c, 409, "CONFLICT");
      } else {
        await c.var.db
          .insert(products)
          .values({ id: productId, ...fields, seasonJson, createdAt: now, updatedAt: now });
      }
    } catch (err) {
      if (isDuplicate(err)) return fail(c, 409, "DUPLICATE");
      throw err;
    }
    await audit(
      c.var.db,
      c.var.email,
      id ? "product.update" : "product.create",
      "product",
      productId,
      {
        price: fields.price,
        salePrice: fields.salePrice,
        stock: fields.stock,
        isActive: fields.isActive,
      },
    );
    await refresh();
    return c.json({ ok: true, id: productId }, id ? 200 : 201);
  }
  admin.post("/products", (c) => saveProduct(c, null));
  admin.put("/products/:id", (c) => saveProduct(c, c.req.param("id")));

  const imagesOf = (db: Database, productId: string) =>
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, productId))
      .orderBy(asc(productImages.sortOrder));

  admin.post("/products/:id/images", async (c) => {
    const productId = c.req.param("id");
    const product = (await c.var.db.select().from(products).where(eq(products.id, productId)))[0];
    if (!product) return fail(c, 404, "NOT_FOUND");
    const form = await c.req.formData().catch(() => null);
    const width = Number(form?.get("width"));
    const height = Number(form?.get("height"));
    const valid = (n: number, max: number) => Number.isInteger(n) && n > 0 && n <= max;
    if (!form || !valid(width, MAX_IMAGE_WIDTH) || !valid(height, MAX_IMAGE_WIDTH * 3)) {
      return fail(c, 400, "INVALID");
    }

    const base = `products/${product.slug}/${product.slug}-${newId().toLowerCase()}-01`;
    const files: { key: string; bytes: Uint8Array; type: string }[] = [];
    for (const size of variantWidthsFor(width)) {
      const file = form.get(`w${size}`) as unknown as Blob | string | null;
      if (!file || typeof file === "string" || file.size > MAX_IMAGE_BYTES) {
        return fail(c, 400, "INVALID");
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = imageType(bytes);
      if (!type) return fail(c, 400, "INVALID");
      files.push({ key: imageObjectKey(base, size), bytes, type });
    }
    for (const file of files) {
      await c.env.IMAGES.put(file.key, file.bytes, { metadata: { contentType: file.type } });
    }

    const existing = await imagesOf(c.var.db, productId);
    await c.var.db.insert(productImages).values({
      id: newId(),
      productId,
      r2KeyBase: base,
      width,
      height,
      alt: `${product.name} extrait de parfum`,
      sortOrder: (existing.at(-1)?.sortOrder ?? 0) + 1,
      isPrimary: existing.length === 0,
    });
    await audit(c.var.db, c.var.email, "image.add", "product", productId);
    await refresh();
    return c.json({ ok: true }, 201);
  });

  admin.post("/images/:id/:action{main|up|down|delete}", async (c) => {
    const image = (
      await c.var.db
        .select()
        .from(productImages)
        .where(eq(productImages.id, c.req.param("id")))
    )[0];
    if (!image) return fail(c, 404, "NOT_FOUND");
    const action = c.req.param("action");
    const list = await imagesOf(c.var.db, image.productId);

    if (action === "delete") {
      await c.var.db.delete(productImages).where(eq(productImages.id, image.id));
      const next = list.find((item) => item.id !== image.id);
      if (image.isPrimary && next) {
        await c.var.db
          .update(productImages)
          .set({ isPrimary: true })
          .where(eq(productImages.id, next.id));
      }
      // The files stay in storage: old cached pages may still point at them.
    } else if (action === "main") {
      await c.var.db
        .update(productImages)
        .set({ isPrimary: false })
        .where(eq(productImages.productId, image.productId));
      await c.var.db
        .update(productImages)
        .set({ isPrimary: true })
        .where(eq(productImages.id, image.id));
    } else {
      const index = list.findIndex((item) => item.id === image.id);
      const target = index + (action === "up" ? -1 : 1);
      if (target >= 0 && target < list.length) {
        [list[index], list[target]] = [list[target]!, list[index]!];
        for (const [position, item] of list.entries()) {
          await c.var.db
            .update(productImages)
            .set({ sortOrder: position + 1 })
            .where(eq(productImages.id, item.id));
        }
      }
    }
    await audit(c.var.db, c.var.email, `image.${action}`, "product", image.productId);
    await refresh();
    return c.json({ ok: true });
  });

  return admin;
}
