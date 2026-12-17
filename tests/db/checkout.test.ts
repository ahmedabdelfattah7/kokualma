import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { counters, orderItems, orders, products } from "@/db/schema";
import type { Database } from "@/db";
import { CheckoutError, ORDER_COUNTER, placeOrder } from "@/server/services/checkout";
import { IDS, makeCheckoutInput, seedTestData, testDb } from "../helpers";

let db: Database;

beforeEach(async () => {
  db = testDb();
  await seedTestData(db);
});

async function stockOf(productId: string): Promise<number> {
  const rows = await db
    .select({ stock: products.stock })
    .from(products)
    .where(eq(products.id, productId));
  return rows[0]?.stock ?? -999;
}

async function counterValue(): Promise<number> {
  const rows = await db
    .select({ value: counters.value })
    .from(counters)
    .where(eq(counters.name, ORDER_COUNTER));
  return rows[0]?.value ?? -999;
}

async function orderCount(): Promise<number> {
  return (await db.select({ id: orders.id }).from(orders)).length;
}

async function expectCheckoutError(promise: Promise<unknown>, code: string, status: number) {
  try {
    await promise;
    expect.unreachable(`expected CheckoutError ${code}`);
  } catch (err) {
    expect(err).toBeInstanceOf(CheckoutError);
    const checkoutError = err as CheckoutError;
    expect(checkoutError.code).toBe(code);
    expect(checkoutError.status).toBe(status);
    return checkoutError;
  }
}

describe("placeOrder", () => {
  it("writes order, items, stock and counter in one batch", async () => {
    const result = await placeOrder(db, makeCheckoutInput());

    expect(result).toMatchObject({
      orderNumber: "KA-1001",
      total: 200000,
      replayed: false,
    });
    expect(result.publicToken).toMatch(/^[0-9a-f]{48}$/);

    const orderRows = await db.select().from(orders);
    expect(orderRows).toHaveLength(1);
    expect(orderRows[0]).toMatchObject({
      orderNumber: "KA-1001",
      status: "pending",
      customerPhone: "+201012345678",
      subtotal: 195000,
      discountTotal: 0,
      shippingFee: 5000,
      total: 200000,
    });

    const items = await db.select().from(orderItems);
    expect(items).toHaveLength(2);
    expect(items.map((i) => [i.productId, i.unitPriceSnapshot, i.quantity, i.lineTotal])).toEqual(
      expect.arrayContaining([
        [IDS.primal, 60000, 2, 120000],
        [IDS.baron, 75000, 1, 75000],
      ]),
    );

    expect(await stockOf(IDS.primal)).toBe(3);
    expect(await stockOf(IDS.baron)).toBe(0);
    expect(await counterValue()).toBe(1001);
  });

  it("returns the existing order for a double submit with the same key", async () => {
    const input = makeCheckoutInput();
    const first = await placeOrder(db, input);
    const second = await placeOrder(db, input);

    expect(second.replayed).toBe(true);
    expect(second.orderNumber).toBe(first.orderNumber);
    expect(second.publicToken).toBe(first.publicToken);
    expect(await orderCount()).toBe(1);
    expect(await stockOf(IDS.primal)).toBe(3);
    expect(await counterValue()).toBe(1001);
  });

  it("rejects the same idempotency key with a different payload", async () => {
    await placeOrder(db, makeCheckoutInput());
    await expectCheckoutError(
      placeOrder(
        db,
        makeCheckoutInput({
          items: [{ productId: IDS.primal, quantity: 1 }],
          expectedTotal: 65000,
        }),
      ),
      "IDEMPOTENCY_CONFLICT",
      409,
    );
    expect(await orderCount()).toBe(1);
  });

  it("returns PRICE_CHANGED with a fresh quote and writes nothing", async () => {
    const err = await expectCheckoutError(
      placeOrder(db, makeCheckoutInput({ expectedTotal: 150000 })),
      "PRICE_CHANGED",
      409,
    );
    expect(err.details?.quote).toEqual({
      subtotal: 195000,
      discountTotal: 0,
      shippingFee: 5000,
      total: 200000,
    });
    expect(await orderCount()).toBe(0);
    expect(await stockOf(IDS.primal)).toBe(5);
    expect(await counterValue()).toBe(1000);
  });

  it("rejects an inactive product", async () => {
    await expectCheckoutError(
      placeOrder(
        db,
        makeCheckoutInput({
          items: [{ productId: IDS.inactive, quantity: 1 }],
          expectedTotal: 55000,
        }),
      ),
      "PRODUCT_UNAVAILABLE",
      409,
    );
    expect(await orderCount()).toBe(0);
  });

  it("rolls back the whole multi-line order when one line fails stock CHECK", async () => {
    // Both products are active, so the pre-check passes; the batch must fail on the sold-out line.
    await expectCheckoutError(
      placeOrder(
        db,
        makeCheckoutInput({
          items: [
            { productId: IDS.primal, quantity: 1 },
            { productId: IDS.soldOut, quantity: 1 },
          ],
          expectedTotal: 135000,
        }),
      ),
      "OUT_OF_STOCK",
      409,
    );

    expect(await orderCount()).toBe(0);
    expect((await db.select().from(orderItems)).length).toBe(0);
    expect(await stockOf(IDS.primal)).toBe(5);
    expect(await stockOf(IDS.soldOut)).toBe(0);
    expect(await counterValue()).toBe(1000);
  });

  it("lets exactly one of two concurrent orders take the last unit", async () => {
    const a = makeCheckoutInput({
      idempotencyKey: "concurrent-attempt-aaaa-0001",
      items: [{ productId: IDS.baron, quantity: 1 }],
      expectedTotal: 80000,
    });
    const b = makeCheckoutInput({
      idempotencyKey: "concurrent-attempt-bbbb-0002",
      items: [{ productId: IDS.baron, quantity: 1 }],
      expectedTotal: 80000,
    });

    const results = await Promise.allSettled([placeOrder(db, a), placeOrder(db, b)]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    const reason = (rejected[0] as PromiseRejectedResult).reason as CheckoutError;
    expect(reason).toBeInstanceOf(CheckoutError);
    expect(reason.code).toBe("OUT_OF_STOCK");

    expect(await stockOf(IDS.baron)).toBe(0);
    expect(await orderCount()).toBe(1);
  });

  it("gives two concurrent orders distinct numbers when stock is sufficient", async () => {
    const [a, b] = ["concurrent-number-aaaa-0001", "concurrent-number-bbbb-0002"].map((key) =>
      makeCheckoutInput({
        idempotencyKey: key,
        items: [{ productId: IDS.primal, quantity: 1 }],
        expectedTotal: 65000,
      }),
    );

    const results = await Promise.all([placeOrder(db, a!), placeOrder(db, b!)]);

    expect(results.map((r) => r.orderNumber).sort()).toEqual(["KA-1001", "KA-1002"]);
    const stored = await db.select({ orderNumber: orders.orderNumber }).from(orders);
    expect(stored.map((o) => o.orderNumber).sort()).toEqual(["KA-1001", "KA-1002"]);
    expect(await stockOf(IDS.primal)).toBe(3);
    expect(await counterValue()).toBe(1002);
  });

  it("applies free shipping at the settings threshold", async () => {
    const result = await placeOrder(
      db,
      makeCheckoutInput({
        items: [{ productId: IDS.primal, quantity: 5 }],
        expectedTotal: 300000,
      }),
    );
    expect(result.total).toBe(300000);
    const orderRows = await db.select().from(orders);
    expect(orderRows[0]).toMatchObject({ subtotal: 300000, shippingFee: 0, total: 300000 });
    expect(await stockOf(IDS.primal)).toBe(0);
  });

  it("refuses a governorate with a null fee or an inactive zone", async () => {
    await expectCheckoutError(
      placeOrder(db, makeCheckoutInput({ customer: { governorate: "TEST Null Fee" } })),
      "ZONE_UNAVAILABLE",
      422,
    );
    await expectCheckoutError(
      placeOrder(db, makeCheckoutInput({ customer: { governorate: "TEST Inactive Zone" } })),
      "ZONE_UNAVAILABLE",
      422,
    );
    expect(await orderCount()).toBe(0);
  });

  it("rejects an invalid Egyptian phone number before writing", async () => {
    await expectCheckoutError(
      placeOrder(db, makeCheckoutInput({ customer: { phone: "01312345678" } })),
      "VALIDATION_ERROR",
      400,
    );
    expect(await orderCount()).toBe(0);
  });
});
