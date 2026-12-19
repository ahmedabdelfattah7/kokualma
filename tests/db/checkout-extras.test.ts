import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:test";
import { coupons, emailLogs, orders, products, settings } from "@/db/schema";
import type { Database } from "@/db";
import { createApp } from "@/server/app";
import { placeOrder } from "@/server/services/checkout";
import { verifyTurnstile } from "@/server/services/protect";
import { quoteCart } from "@/server/services/quote";
import { IDS, makeCheckoutInput, seedTestData, TEST_NOW, testDb } from "../helpers";

let db: Database;

beforeEach(async () => {
  db = testDb();
  await db.delete(emailLogs);
  await seedTestData(db);
  await db.delete(coupons);
});

async function addCoupon(overrides: Partial<typeof coupons.$inferInsert> = {}) {
  await db.insert(coupons).values({
    id: "01TEST000000000000000000K1",
    code: "TEST10",
    type: "percent",
    value: 10,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
    ...overrides,
  });
}

const usedCount = async () => (await db.select().from(coupons))[0]!.usedCount;
const orderCount = async () => (await db.select().from(orders)).length;

// 2 x 600 + 1 x 750 = EGP 1,950; 10% = 195; delivery 50.
const withCoupon = (idempotencyKey = "test-idempotency-key-0001") => ({
  ...makeCheckoutInput({ idempotencyKey, expectedTotal: 180500 }),
  couponCode: "TEST10",
});

describe("coupons at checkout", () => {
  it("applies the discount and counts the use once, even on a replay", async () => {
    await addCoupon();
    await placeOrder(db, withCoupon(), TEST_NOW);
    await placeOrder(db, withCoupon(), TEST_NOW);
    expect(await usedCount()).toBe(1);
    expect((await db.select().from(orders))[0]).toMatchObject({
      discountTotal: 19500,
      couponCode: "TEST10",
    });
  });

  it.each([
    ["expired", { expiresAt: TEST_NOW - 1 }],
    ["inactive", { isActive: false }],
    ["used up", { maxUses: 1, usedCount: 1 }],
    ["below minimum", { minSubtotal: 10_000_00 }],
  ])("rejects a coupon that is %s and writes nothing", async (_, overrides) => {
    await addCoupon(overrides);
    await expect(placeOrder(db, withCoupon(), TEST_NOW)).rejects.toMatchObject({
      code: "COUPON_UNAVAILABLE",
    });
    expect(await orderCount()).toBe(0);
  });

  it("gives the last use to only one of two concurrent orders", async () => {
    await addCoupon({ maxUses: 1 });
    await db.update(products).set({ stock: 10 });
    const results = await Promise.allSettled([
      placeOrder(db, withCoupon("test-idempotency-key-000a"), TEST_NOW),
      placeOrder(db, withCoupon("test-idempotency-key-000b"), TEST_NOW),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await orderCount()).toBe(1);
    expect(await usedCount()).toBe(1);
  });
});

describe("payment methods", () => {
  it("refuses a transfer method the owner has not configured", async () => {
    await expect(
      placeOrder(db, { ...makeCheckoutInput(), paymentMethod: "instapay" }, TEST_NOW),
    ).rejects.toMatchObject({ code: "PAYMENT_UNAVAILABLE" });
    expect(await orderCount()).toBe(0);
  });

  it("stores a configured transfer method", async () => {
    await db
      .insert(settings)
      .values({ key: "payment_instapay_address", value: "test@fake", updatedAt: TEST_NOW });
    await placeOrder(db, { ...makeCheckoutInput(), paymentMethod: "instapay" }, TEST_NOW);
    expect((await db.select().from(orders))[0]).toMatchObject({
      paymentMethod: "instapay",
      status: "pending",
    });
  });
});

describe("quoteCart", () => {
  it("prices the cart, flags problem lines and waits for a governorate", async () => {
    const quote = await quoteCart(db, {
      items: [
        { productId: IDS.primal, quantity: 2 },
        { productId: IDS.baron, quantity: 3 },
        { productId: IDS.soldOut, quantity: 1 },
        { productId: IDS.inactive, quantity: 1 },
      ],
      couponCode: undefined,
    });
    if ("error" in quote) throw new Error(quote.error);
    expect(quote.lines.map((line) => line.status).sort()).toEqual(
      ["ok", "insufficient", "sold_out", "unavailable"].sort(),
    );
    expect(quote).toMatchObject({ subtotal: 120000, shippingFee: null, total: null });
    const byStatus = Object.fromEntries(quote.lines.map((line) => [line.status, line]));
    // Over-stock line reports what can be ordered, so the cart can be lowered to it.
    expect(byStatus.insufficient).toMatchObject({ available: expect.any(Number) });
    expect(byStatus.insufficient?.maxQty).toBe(byStatus.insufficient?.available);
    expect(byStatus.sold_out?.maxQty).toBe(0);
    expect(byStatus.unavailable?.maxQty).toBe(0);
  });

  it("gives no total for a governorate without a fee", async () => {
    const quote = await quoteCart(db, {
      items: [{ productId: IDS.primal, quantity: 1 }],
      governorate: "TEST Null Fee",
      couponCode: undefined,
    });
    expect(quote).toMatchObject({ total: null });
  });
});

describe("anti-spam", () => {
  const testEnv = (extra: Partial<CloudflareEnv> = {}) =>
    ({ DB: env.DB, APP_ENV: "test", ...extra }) as unknown as CloudflareEnv;

  const post = (app: ReturnType<typeof createApp>, bindings: CloudflareEnv, body: unknown) =>
    app.fetch(
      new Request("http://localhost/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      bindings,
    );

  it("returns 429 when the rate limiter refuses", async () => {
    const res = await post(
      createApp(),
      testEnv({ CHECKOUT_RATE_LIMITER: { limit: async () => ({ success: false }) } }),
      makeCheckoutInput(),
    );
    expect(res.status).toBe(429);
    expect(await orderCount()).toBe(0);
  });

  it("refuses orders in staging when Turnstile is not configured", async () => {
    const res = await post(createApp(), testEnv({ APP_ENV: "staging" }), makeCheckoutInput());
    expect(res.status).toBe(503);
    expect(await orderCount()).toBe(0);
  });

  it("checks the Turnstile result", async () => {
    const bindings = testEnv({ TURNSTILE_SECRET_KEY: "test-secret" });
    const answer = (success: boolean) =>
      vi.fn(async () => Response.json({ success })) as unknown as typeof fetch;
    await expect(verifyTurnstile(bindings, "t", undefined, answer(false))).rejects.toMatchObject({
      code: "VERIFICATION_FAILED",
    });
    await expect(verifyTurnstile(bindings, undefined, undefined)).rejects.toMatchObject({
      code: "VERIFICATION_FAILED",
    });
    await expect(verifyTurnstile(bindings, "t", undefined, answer(true))).resolves.toBeUndefined();
  });

  it("does not verify again when the same order is retried", async () => {
    const verify = vi.fn(async () => {});
    await placeOrder(db, makeCheckoutInput(), TEST_NOW, verify);
    await placeOrder(db, makeCheckoutInput(), TEST_NOW, verify);
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it("refreshes the catalogue when an order empties the stock", async () => {
    const revalidateProducts = vi.fn();
    const res = await post(createApp({ revalidateProducts }), testEnv(), makeCheckoutInput());
    expect(res.status).toBe(201);
    expect(revalidateProducts).toHaveBeenCalledTimes(1);
    expect(await res.json()).not.toHaveProperty("soldOutSomething");
  });
});

describe("order emails after checkout", () => {
  const bindings = () => ({ DB: env.DB, APP_ENV: "test" }) as unknown as CloudflareEnv;
  const request = () =>
    new Request("http://localhost/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(makeCheckoutInput()),
    });

  it("records one owner attempt per new order and none for a replay", async () => {
    await db.delete(emailLogs);
    const app = createApp();
    expect((await app.fetch(request(), bindings())).status).toBe(201);
    const replay = await app.fetch(request(), bindings());
    expect(replay.status).toBe(200);
    expect(await replay.json()).not.toHaveProperty("orderId");
    // Email is not configured in tests, so the attempt is logged as failed; the order stands.
    expect(await db.select().from(emailLogs)).toMatchObject([
      { kind: "order_owner", status: "failed" },
    ]);
  });
});
