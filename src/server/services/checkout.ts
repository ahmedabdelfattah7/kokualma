import { eq, inArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { Database } from "@/db";
import { counters, orderItems, orders, products, settings, shippingZones } from "@/db/schema";
import { newId, newPublicToken, sha256Hex } from "@/lib/ids";
import { normalizeEgyptianPhone } from "@/lib/phone";
import { mergeCheckoutItems, type CheckoutRequest } from "@/lib/schemas/checkout";
import { computeTotals } from "@/lib/totals";

export const ORDER_COUNTER = "order_number";
export const ORDER_NUMBER_START = 1000;

export type CheckoutErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_ITEMS"
  | "PRODUCT_UNAVAILABLE"
  | "ZONE_UNAVAILABLE"
  | "PRICE_CHANGED"
  | "IDEMPOTENCY_CONFLICT"
  | "OUT_OF_STOCK"
  | "ORDER_NOT_CONFIGURED"
  | "INTERNAL_ERROR";

export type CheckoutErrorStatus = 400 | 403 | 409 | 422 | 429 | 500;

export class CheckoutError extends Error {
  readonly code: CheckoutErrorCode;
  readonly status: CheckoutErrorStatus;
  readonly details?: Record<string, unknown>;

  constructor(
    code: CheckoutErrorCode,
    status: CheckoutErrorStatus,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "CheckoutError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface CheckoutResult {
  orderNumber: string;
  publicToken: string;
  total: number;
  replayed: boolean;
}

interface ExistingOrder {
  orderNumber: string;
  publicToken: string;
  total: number;
  requestHash: string;
}

function errorText(err: unknown): string {
  const parts: string[] = [];
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current; depth += 1) {
    if (current instanceof Error) {
      parts.push(current.message);
      current = (current as Error & { cause?: unknown }).cause;
    } else {
      parts.push(String(current));
      break;
    }
  }
  return parts.join(" | ");
}

async function findOrderByIdempotencyKey(
  db: Database,
  idempotencyKey: string,
): Promise<ExistingOrder | null> {
  const rows = await db
    .select({
      orderNumber: orders.orderNumber,
      publicToken: orders.publicToken,
      total: orders.total,
      requestHash: orders.requestHash,
    })
    .from(orders)
    .where(eq(orders.idempotencyKey, idempotencyKey))
    .limit(1);
  return rows[0] ?? null;
}

function replay(existing: ExistingOrder, requestHash: string): CheckoutResult {
  if (existing.requestHash !== requestHash) {
    throw new CheckoutError(
      "IDEMPOTENCY_CONFLICT",
      409,
      "This checkout attempt was already used with different details. Please refresh and try again.",
    );
  }
  return {
    orderNumber: existing.orderNumber,
    publicToken: existing.publicToken,
    total: existing.total,
    replayed: true,
  };
}

function parseThreshold(raw: string | undefined): number | null {
  if (raw == null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 ? value : null;
}

/**
 * Phase 0 prototype of the checkout write path (KUKOALMA_AGENT_PLAN.md §9).
 * Not yet included (later phases): Turnstile, rate limiting, coupons, email_logs rows,
 * and revalidating the catalogue when stock reaches 0. The server computes every amount.
 */
export async function placeOrder(
  db: Database,
  input: CheckoutRequest,
  now: number = Date.now(),
): Promise<CheckoutResult> {
  const mergedResult = mergeCheckoutItems(input.items);
  if (!mergedResult.ok) {
    throw new CheckoutError("INVALID_ITEMS", 400, mergedResult.message);
  }
  const merged = mergedResult.items;

  const phone = normalizeEgyptianPhone(input.customer.phone);
  if (!phone) {
    throw new CheckoutError(
      "VALIDATION_ERROR",
      400,
      "Please enter a valid Egyptian mobile number (e.g. 01012345678).",
    );
  }

  const customer = {
    name: input.customer.name,
    phone,
    email: input.customer.email ?? null,
    governorate: input.customer.governorate,
    city: input.customer.city,
    address: input.customer.address,
    notes: input.customer.notes ?? null,
  };

  const requestHash = await sha256Hex(
    JSON.stringify({
      items: merged.map((item) => [item.productId, item.quantity]),
      customer,
      couponCode: input.couponCode ?? null,
      expectedTotal: input.expectedTotal,
    }),
  );

  // 1. Idempotency lookup happens before any side effect (and before Turnstile in Phase 3).
  const existing = await findOrderByIdempotencyKey(db, input.idempotencyKey);
  if (existing) return replay(existing, requestHash);

  // 2. Read products, zone and settings.
  const productIds = merged.map((item) => item.productId);
  const productRows = await db
    .select({
      id: products.id,
      name: products.name,
      price: products.price,
      salePrice: products.salePrice,
      stock: products.stock,
      isActive: products.isActive,
    })
    .from(products)
    .where(inArray(products.id, productIds));

  const productById = new Map(productRows.map((row) => [row.id, row]));
  const pricedLines = merged.map((item) => {
    const product = productById.get(item.productId);
    if (!product || !product.isActive) {
      throw new CheckoutError(
        "PRODUCT_UNAVAILABLE",
        409,
        "One of the products in your cart is no longer available. Please review your cart.",
      );
    }
    return {
      productId: product.id,
      name: product.name,
      unitPrice: product.salePrice ?? product.price,
      quantity: item.quantity,
    };
  });

  const zoneRows = await db
    .select({ fee: shippingZones.fee, isActive: shippingZones.isActive })
    .from(shippingZones)
    .where(eq(shippingZones.governorate, customer.governorate))
    .limit(1);
  const zone = zoneRows[0];
  if (!zone || !zone.isActive || zone.fee == null) {
    throw new CheckoutError(
      "ZONE_UNAVAILABLE",
      422,
      "We cannot deliver to this governorate yet. Please contact us on WhatsApp.",
    );
  }

  const thresholdRows = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, "free_shipping_threshold"))
    .limit(1);
  const freeShippingThreshold = parseThreshold(thresholdRows[0]?.value);

  const totals = computeTotals({
    lines: pricedLines,
    coupon: null, // Coupons are wired in Phase 3.
    zoneFee: zone.fee,
    freeShippingThreshold,
  });

  // 3. The customer's expected total must still match the server quote.
  if (totals.total !== input.expectedTotal) {
    throw new CheckoutError(
      "PRICE_CHANGED",
      409,
      "Prices or delivery fees changed since you reviewed your order. Please check the new total and confirm again.",
      { quote: totals },
    );
  }

  // 4. Build the single D1 batch. Any statement error rolls the whole batch back.
  // This read only detects a missing counter; the number itself is assigned inside the batch.
  const counterRows = await db
    .select({ value: counters.value })
    .from(counters)
    .where(eq(counters.name, ORDER_COUNTER))
    .limit(1);
  if (!counterRows[0]) {
    throw new CheckoutError(
      "ORDER_NOT_CONFIGURED",
      500,
      "Orders are temporarily unavailable. Please try again shortly.",
    );
  }

  const orderId = newId(now);
  const publicToken = newPublicToken();

  const stockUpdates = pricedLines.map((line) =>
    db
      .update(products)
      .set({
        // Price/active guard + stock guard in one statement. A mismatch sets stock to -1,
        // which violates CHECK (stock >= 0) and aborts the entire batch.
        stock: sql`CASE WHEN ${products.isActive} = 1 AND COALESCE(${products.salePrice}, ${products.price}) = ${line.unitPrice} THEN ${products.stock} - ${line.quantity} ELSE -1 END`,
        updatedAt: now,
      })
      .where(eq(products.id, line.productId)),
  );

  const counterUpdate = db
    .update(counters)
    .set({ value: sql`MAX(${counters.value}, ${ORDER_NUMBER_START}) + 1` })
    .where(eq(counters.name, ORDER_COUNTER));

  // Must run after counterUpdate: it reads the value that statement just wrote.
  const orderInsert = db
    .insert(orders)
    .values({
      id: orderId,
      orderNumber: sql`'KA-' || (SELECT ${counters.value} FROM ${counters} WHERE ${counters.name} = ${ORDER_COUNTER})`,
      publicToken,
      idempotencyKey: input.idempotencyKey,
      requestHash,
      status: "pending",
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      governorate: customer.governorate,
      city: customer.city,
      address: customer.address,
      notes: customer.notes,
      internalNote: null,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      shippingFee: totals.shippingFee,
      total: totals.total,
      couponCode: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ orderNumber: orders.orderNumber });

  const itemRows = pricedLines.map((line) => ({
    id: newId(now),
    orderId,
    productId: line.productId,
    productNameSnapshot: line.name,
    unitPriceSnapshot: line.unitPrice,
    quantity: line.quantity,
    lineTotal: line.unitPrice * line.quantity,
  }));

  const itemsInsert = db.insert(orderItems).values(itemRows);

  const batch = [...stockUpdates, counterUpdate, orderInsert, itemsInsert] as unknown as [
    BatchItem<"sqlite">,
    ...BatchItem<"sqlite">[],
  ];

  let orderNumber: string;
  try {
    const results = await db.batch(batch);
    // The order insert follows the stock updates and the counter update.
    const inserted = results[stockUpdates.length + 1] as { orderNumber: string }[];
    orderNumber = inserted[0]!.orderNumber;
  } catch (err) {
    const text = errorText(err);

    if (/UNIQUE constraint failed: orders\.idempotency_key/i.test(text)) {
      const raced = await findOrderByIdempotencyKey(db, input.idempotencyKey);
      if (raced) return replay(raced, requestHash);
    }
    if (/CHECK constraint failed: products_stock_non_negative/i.test(text)) {
      throw new CheckoutError(
        "OUT_OF_STOCK",
        409,
        "Sorry, one of the products in your cart just sold out or is short on stock. Please review your cart.",
      );
    }
    if (/CHECK constraint failed: products_(sale_price_valid|price_positive)/i.test(text)) {
      throw new CheckoutError(
        "PRICE_CHANGED",
        409,
        "Prices changed since you reviewed your order. Please refresh and try again.",
      );
    }
    throw new CheckoutError(
      "INTERNAL_ERROR",
      500,
      "We could not place your order. Please try again.",
    );
  }

  return { orderNumber, publicToken, total: totals.total, replayed: false };
}
