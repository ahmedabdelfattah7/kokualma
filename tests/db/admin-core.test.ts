import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { generateKeyPair, SignJWT } from "jose";
import { auditLogs, coupons, emailLogs, orders, products } from "@/db/schema";
import type { Database } from "@/db";
import { getAdminEmail } from "@/server/auth/access";
import { placeOrder } from "@/server/services/checkout";
import { changeOrderStatus } from "@/server/services/orders";
import { IDS, makeCheckoutInput, seedTestData, TEST_NOW, testDb } from "../helpers";

let db: Database;

beforeEach(async () => {
  db = testDb();
  await db.delete(emailLogs);
  await db.delete(auditLogs);
  await seedTestData(db);
  await db.delete(coupons);
});

const stock = async (id: string) =>
  (await db.select().from(products).where(eq(products.id, id)))[0]!.stock;
const orderId = async () => (await db.select().from(orders))[0]!.id;

describe("order status", () => {
  it("restores stock and coupon use exactly once on a double cancel", async () => {
    await db.insert(coupons).values({
      id: "01TEST000000000000000000K1",
      code: "TEST10",
      type: "percent",
      value: 10,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    });
    await placeOrder(db, { ...makeCheckoutInput({ expectedTotal: 180500 }), couponCode: "TEST10" });
    expect(await stock(IDS.primal)).toBe(3);
    const id = await orderId();
    const results = await Promise.all([
      changeOrderStatus(db, id, "pending", "cancelled", "a@example.test"),
      changeOrderStatus(db, id, "pending", "cancelled", "a@example.test"),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await stock(IDS.primal)).toBe(5);
    expect(await stock(IDS.baron)).toBe(1);
    expect((await db.select().from(coupons))[0]!.usedCount).toBe(0);
    expect(await db.select().from(auditLogs)).toHaveLength(1);
  });

  it("only allows the defined moves", async () => {
    await placeOrder(db, makeCheckoutInput());
    const id = await orderId();
    expect(await changeOrderStatus(db, id, "pending", "delivered", "a")).toMatchObject({
      code: "INVALID_TRANSITION",
    });
    expect(await changeOrderStatus(db, id, "confirmed", "shipped", "a")).toMatchObject({
      code: "CONFLICT",
    });
    expect((await changeOrderStatus(db, id, "pending", "confirmed", "a")).ok).toBe(true);
  });
});

describe("admin authentication", () => {
  const env = (values: Partial<CloudflareEnv>) => values as CloudflareEnv;
  const access = env({ APP_ENV: "production", ACCESS_TEAM_DOMAIN: "t.test", ACCESS_AUD: "aud1" });

  async function sign(key: CryptoKey, claims: { aud?: string; iss?: string; exp?: string } = {}) {
    return new SignJWT({ email: "owner@example.test" })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(claims.iss ?? "https://t.test")
      .setAudience(claims.aud ?? "aud1")
      .setExpirationTime(claims.exp ?? "5m")
      .sign(key);
  }

  it("accepts only a valid token for this application", async () => {
    const good = await generateKeyPair("RS256");
    const other = await generateKeyPair("RS256");
    const keys = async () => good.publicKey;
    const check = async (token: string | null) =>
      getAdminEmail(access, { token, host: "shop.test" }, keys);
    expect(await check(await sign(good.privateKey))).toBe("owner@example.test");
    expect(await check(await sign(other.privateKey))).toBeNull();
    expect(await check(await sign(good.privateKey, { aud: "x" }))).toBeNull();
    expect(await check(await sign(good.privateKey, { iss: "https://evil.test" }))).toBeNull();
    expect(await check(await sign(good.privateKey, { exp: "-1m" }))).toBeNull();
    expect(await check(null)).toBeNull();
  });

  it("refuses a signed-in person who is not on the admin list", async () => {
    const pair = await generateKeyPair("RS256");
    const token = await sign(pair.privateKey);
    const check = (ADMIN_EMAILS: string) =>
      getAdminEmail(
        env({ ...access, ADMIN_EMAILS }),
        { token, host: "shop.test" },
        async () => pair.publicKey,
      );
    expect(await check("Owner@Example.test, b@example.test")).toBe("owner@example.test");
    expect(await check("b@example.test")).toBeNull();
  });

  it("keeps the local bypass dead outside local development", async () => {
    const at = (APP_ENV: string, host: string) =>
      getAdminEmail(env({ APP_ENV, ADMIN_LOCAL_BYPASS: "true" }), { token: null, host });
    expect(await at("local", "localhost:3000")).toBe("local-admin@localhost");
    expect(await at("staging", "localhost:3000")).toBeNull();
    expect(await at("production", "localhost")).toBeNull();
    expect(await at("local", "kukoalma.com")).toBeNull();
    expect(await at("local", "localhost.evil.test")).toBeNull();
  });
});
