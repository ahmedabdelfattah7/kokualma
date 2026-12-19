import { asc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import { coupons, productImages, products, settings, shippingZones } from "@/db/schema";
import { PAYMENT_SETTING_KEYS, type TransferMethod } from "@/lib/payment";
import {
  MAX_QTY_PER_PRODUCT,
  mergeCheckoutItems,
  type CartQuoteRequest,
} from "@/lib/schemas/checkout";
import { pick } from "@/lib/i18n";
import { computeTotals } from "@/lib/totals";

export type CouponRow = typeof coupons.$inferSelect;

export async function readSetting(db: Database, key: string): Promise<string | null> {
  const rows = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);
  return rows[0]?.value.trim() || null;
}

export async function readFreeShippingThreshold(db: Database): Promise<number | null> {
  const raw = await readSetting(db, "free_shipping_threshold");
  if (raw == null) return null;
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 ? value : null;
}

/** Transfer methods the owner has configured, with where to send the money. */
export async function readTransferDestinations(
  db: Database,
): Promise<Partial<Record<TransferMethod, string>>> {
  const result: Partial<Record<TransferMethod, string>> = {};
  for (const [method, key] of Object.entries(PAYMENT_SETTING_KEYS)) {
    const value = await readSetting(db, key);
    if (value) result[method as TransferMethod] = value;
  }
  return result;
}

/** Returns the coupon when it can be used on this subtotal, otherwise why it cannot. */
export async function findCoupon(
  db: Database,
  code: string,
  subtotal: number,
  now: number,
): Promise<{ coupon: CouponRow; message?: undefined } | { coupon?: undefined; message: string }> {
  const row = (await db.select().from(coupons).where(eq(coupons.code, code)).limit(1))[0];
  if (!row || !row.isActive) return { message: "This code is not valid." };
  if (row.expiresAt != null && row.expiresAt <= now) return { message: "This code has expired." };
  if (row.maxUses != null && row.usedCount >= row.maxUses) {
    return { message: "This code has been fully used." };
  }
  if (subtotal < row.minSubtotal) {
    return { message: "Your cart is below the minimum for this code." };
  }
  return { coupon: row };
}

export function toCouponRule(row: CouponRow) {
  return {
    type: row.type as "percent" | "fixed",
    value: row.value,
    freeShipping: row.freeShipping,
    minSubtotal: row.minSubtotal,
  };
}

export type LineStatus = "ok" | "unavailable" | "sold_out" | "insufficient";

export interface QuoteLine {
  productId: string;
  quantity: number;
  status: LineStatus;
  name: string;
  slug: string | null;
  unitPrice: number;
  regularPrice: number;
  /** Only set when status is "insufficient". */
  available?: number;
  /** Most the customer can order now: stock capped at the per-product limit; 0 when unavailable. */
  maxQty: number;
  image: { r2KeyBase: string; width: number; height: number } | null;
}

export interface Quote {
  lines: QuoteLine[];
  subtotal: number;
  discountTotal: number;
  /** null until a deliverable governorate is chosen. */
  shippingFee: number | null;
  total: number | null;
  coupon: { code: string; applied: boolean; message?: string } | null;
}

/** Prices a cart for display. Writes nothing; placing the order recomputes everything. */
export async function quoteCart(
  db: Database,
  input: CartQuoteRequest,
  now: number = Date.now(),
): Promise<Quote | { error: string }> {
  const merged = mergeCheckoutItems(input.items);
  if (!merged.ok) return { error: merged.message };

  const ids = merged.items.map((item) => item.productId);
  const rows = await db.select().from(products).where(inArray(products.id, ids));
  const images = await db
    .select()
    .from(productImages)
    .where(inArray(productImages.productId, ids))
    .orderBy(asc(productImages.sortOrder));

  const lines: QuoteLine[] = merged.items.map(({ productId, quantity }) => {
    const product = rows.find((row) => row.id === productId);
    if (!product || !product.isActive) {
      return {
        productId,
        quantity,
        status: "unavailable",
        name: "No longer available",
        slug: null,
        unitPrice: 0,
        regularPrice: 0,
        maxQty: 0,
        image: null,
      };
    }
    const own = images.filter((image) => image.productId === productId);
    const image = own.find((item) => item.isPrimary) ?? own[0];
    const status: LineStatus =
      product.stock <= 0 ? "sold_out" : product.stock < quantity ? "insufficient" : "ok";
    return {
      productId,
      quantity,
      status,
      name: pick(input.locale ?? "en", product.name, product.nameAr),
      slug: product.slug,
      unitPrice: product.salePrice ?? product.price,
      regularPrice: product.price,
      maxQty: Math.max(0, Math.min(product.stock, MAX_QTY_PER_PRODUCT)),
      ...(status === "insufficient" ? { available: product.stock } : {}),
      image: image
        ? { r2KeyBase: image.r2KeyBase, width: image.width, height: image.height }
        : null,
    };
  });

  const priced = lines.filter((line) => line.status === "ok");
  const subtotal = priced.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  let couponRow: CouponRow | null = null;
  let couponState: Quote["coupon"] = null;
  if (input.couponCode) {
    const found = await findCoupon(db, input.couponCode, subtotal, now);
    couponRow = found.coupon ?? null;
    couponState = {
      code: input.couponCode,
      applied: Boolean(found.coupon),
      ...(found.message ? { message: found.message } : {}),
    };
  }

  let zoneFee: number | null = null;
  if (input.governorate) {
    const zone = (
      await db
        .select()
        .from(shippingZones)
        .where(eq(shippingZones.governorate, input.governorate))
        .limit(1)
    )[0];
    if (zone?.isActive) zoneFee = zone.fee;
  }

  const totals = computeTotals({
    lines: priced,
    coupon: couponRow ? toCouponRule(couponRow) : null,
    zoneFee: zoneFee ?? 0,
    freeShippingThreshold: await readFreeShippingThreshold(db),
  });

  return {
    lines,
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal,
    shippingFee: zoneFee == null ? null : totals.shippingFee,
    total: zoneFee == null ? null : totals.total,
    coupon: couponState,
  };
}
