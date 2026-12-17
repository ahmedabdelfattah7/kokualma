import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asc, eq } from "drizzle-orm";
import type { Database } from "@/db";
import { emailLogs, orders, settings } from "@/db/schema";
import { placeOrder } from "@/server/services/checkout";
import {
  resendOrderEmails,
  sendOrderEmails,
  UNCONFIGURED_RECIPIENT,
  type EmailEnv,
} from "@/server/email";
import { createFakeSender } from "../helpers-email";
import { makeCheckoutInput, seedTestData, TEST_NOW, testDb } from "../helpers";

let db: Database;

const EMAIL_ENV: EmailEnv = {
  APP_ENV: "test",
  EMAIL_FROM: "KUKO ALMA <orders@example.test>",
  EMAIL_REPLY_TO: "reply@example.test",
  SITE_URL: "https://staging.example.test",
};

async function setNotificationEmails(raw: string): Promise<void> {
  await db.delete(settings).where(eq(settings.key, "notification_emails"));
  await db.insert(settings).values({
    key: "notification_emails",
    value: raw,
    updatedAt: TEST_NOW,
  });
}

async function placeTestOrder(options: { email?: string; name?: string } = {}) {
  const result = await placeOrder(
    db,
    makeCheckoutInput({
      idempotencyKey: "email-test-idempotency-0001",
      customer: {
        ...(options.email ? { email: options.email } : {}),
        ...(options.name ? { name: options.name } : {}),
      },
    }),
  );
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, result.orderNumber))
    .limit(1);
  const order = rows[0];
  if (!order) throw new Error("test order was not created");
  return order;
}

async function logsFor(orderId: string) {
  return db
    .select()
    .from(emailLogs)
    .where(eq(emailLogs.orderId, orderId))
    .orderBy(asc(emailLogs.createdAt), asc(emailLogs.id));
}

beforeEach(async () => {
  db = testDb();
  await seedTestData(db);
  await setNotificationEmails("Owner@Example.test, second-owner@example.test");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sendOrderEmails", () => {
  it("sends owner and customer emails and marks email_logs sent", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const { sender, calls } = createFakeSender();

    const result = await sendOrderEmails(db, EMAIL_ENV, order.id, {
      sender,
      now: TEST_NOW + 1000,
    });

    expect(result.ok).toBe(true);
    expect(result.orderNumber).toBe(order.orderNumber);
    expect(result.attempts.map((a) => [a.kind, a.recipient, a.status])).toEqual([
      ["order_owner", "owner@example.test", "sent"],
      ["order_owner", "second-owner@example.test", "sent"],
      ["order_customer", "customer@example.test", "sent"],
    ]);

    expect(calls).toHaveLength(3);
    const ownerCall = calls[0]!;
    expect(ownerCall.message.from).toBe("KUKO ALMA <orders@example.test>");
    expect(ownerCall.message.to).toBe("owner@example.test");
    expect(ownerCall.message.replyTo).toBe("customer@example.test");
    expect(ownerCall.message.subject).toContain(order.orderNumber);
    expect(ownerCall.message.html).toContain(order.orderNumber);
    expect(ownerCall.message.html).toContain("TEST Primal");
    expect(ownerCall.message.html).toContain("Test Customer");
    expect(ownerCall.message.html).toContain("+201012345678");
    expect(ownerCall.message.html).toContain("1 Test Street, Test District");
    expect(ownerCall.message.html).toContain("EGP 1,950");
    expect(ownerCall.message.html).toContain("EGP 2,000");
    expect(ownerCall.message.html).toContain(
      `https://staging.example.test/admin/orders/${order.id}`,
    );
    expect(ownerCall.message.html).toContain("Open order in admin");
    expect(ownerCall.message.text).toContain("TEST Primal x 2 @ EGP 600 = EGP 1,200");
    expect(ownerCall.message.text).toContain(
      `Admin: https://staging.example.test/admin/orders/${order.id}`,
    );

    const customerCall = calls[2]!;
    expect(customerCall.message.to).toBe("customer@example.test");
    expect(customerCall.message.replyTo).toBe("reply@example.test");
    expect(customerCall.message.subject).toContain(order.orderNumber);
    expect(customerCall.message.html).toContain("Cash on delivery (COD)");
    expect(customerCall.message.html).toContain("EGP 2,000");
    expect(customerCall.message.html).not.toContain("/admin/orders/");
    expect(customerCall.message.text).toContain("Cash on delivery (COD)");
    expect(customerCall.message.text).not.toContain("/admin/orders/");

    const keys = calls.map((call) => call.options.idempotencyKey);
    expect(new Set(keys).size).toBe(3);
    expect(keys[0]).toMatch(/^order-email\/order_owner\//);
    expect(keys[2]).toMatch(/^order-email\/order_customer\//);
    for (const key of keys) expect(key.length).toBeLessThanOrEqual(256);

    const logs = await logsFor(order.id);
    expect(logs).toHaveLength(3);
    for (const log of logs) {
      expect(log.status).toBe("sent");
      expect(log.providerId).toMatch(/^fake-email-/);
      expect(log.error).toBeNull();
    }
    expect(logs.map((l) => [l.kind, l.recipient])).toEqual(
      expect.arrayContaining([
        ["order_owner", "owner@example.test"],
        ["order_owner", "second-owner@example.test"],
        ["order_customer", "customer@example.test"],
      ]),
    );
  });

  it("sends only the owner email when the order has no customer email", async () => {
    const order = await placeTestOrder();
    const { sender, calls } = createFakeSender();

    const result = await sendOrderEmails(db, EMAIL_ENV, order.id, { sender });

    expect(result.ok).toBe(true);
    expect(result.attempts.map((a) => [a.kind, a.status])).toEqual([
      ["order_owner", "sent"],
      ["order_owner", "sent"],
      ["order_customer", "skipped"],
    ]);
    expect(calls).toHaveLength(2);
    expect(calls.every((call) => call.message.to !== "customer@example.test")).toBe(true);
    const logs = await logsFor(order.id);
    expect(logs).toHaveLength(2);
    expect(logs.every((log) => log.kind === "order_owner")).toBe(true);
  });

  it("never throws, keeps the order, and records failed logs when the sender fails", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const { sender } = createFakeSender({
      fail: (message) => (message.to === "customer@example.test" ? "provider down" : null),
    });

    const result = await sendOrderEmails(db, EMAIL_ENV, order.id, { sender });

    expect(result.ok).toBe(false);
    expect(result.attempts.map((a) => [a.recipient, a.status])).toEqual([
      ["owner@example.test", "sent"],
      ["second-owner@example.test", "sent"],
      ["customer@example.test", "failed"],
    ]);
    expect(result.attempts[2]!.error).toBe("provider down");

    const logs = await logsFor(order.id);
    const customerLog = logs.find((log) => log.kind === "order_customer");
    expect(customerLog).toMatchObject({
      status: "failed",
      providerId: null,
      error: "provider down",
    });
    const ownerLogs = logs.filter((log) => log.kind === "order_owner");
    expect(ownerLogs.every((log) => log.status === "sent")).toBe(true);

    const stillThere = await db.select().from(orders).where(eq(orders.id, order.id));
    expect(stillThere).toHaveLength(1);
  });

  it("fails closed without network calls when EMAIL_FROM or RESEND_API_KEY is missing", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const noFrom = await sendOrderEmails(
      db,
      { ...EMAIL_ENV, EMAIL_FROM: "", RESEND_API_KEY: "re_fake_config_test" },
      order.id,
    );
    expect(noFrom.ok).toBe(false);
    expect(noFrom.attempts.map((a) => a.status)).toEqual(["failed", "failed", "failed"]);
    expect(noFrom.attempts[0]!.error).toBe("EMAIL_FROM is not configured");

    const noKey = await sendOrderEmails(db, { ...EMAIL_ENV, RESEND_API_KEY: "" }, order.id);
    expect(noKey.ok).toBe(false);
    expect(noKey.attempts.every((a) => a.status === "failed")).toBe(true);
    expect(noKey.attempts[0]!.error).toBe("RESEND_API_KEY is not configured");
    expect(fetchSpy).not.toHaveBeenCalled();

    const logs = await logsFor(order.id);
    expect(logs).toHaveLength(6);
    expect(logs.every((log) => log.status === "failed" && log.providerId === null)).toBe(true);
    expect(logs.some((log) => log.error === "EMAIL_FROM is not configured")).toBe(true);
    expect(logs.some((log) => log.error === "RESEND_API_KEY is not configured")).toBe(true);
  });

  it("records a failed owner log when notification emails are missing or invalid", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    await db.delete(settings).where(eq(settings.key, "notification_emails"));

    const first = createFakeSender();
    const missing = await sendOrderEmails(db, EMAIL_ENV, order.id, { sender: first.sender });
    expect(missing.ok).toBe(false);
    expect(missing.attempts[0]).toMatchObject({
      kind: "order_owner",
      recipient: UNCONFIGURED_RECIPIENT,
      status: "failed",
    });
    expect(missing.attempts[0]!.error).toContain("settings.notification_emails");
    expect(first.calls).toHaveLength(1);
    expect(first.calls[0]!.message.to).toBe("customer@example.test");

    await setNotificationEmails("not-an-email, also-bad");
    const second = createFakeSender();
    const invalid = await sendOrderEmails(db, EMAIL_ENV, order.id, {
      sender: second.sender,
      now: TEST_NOW + 2000,
    });
    expect(invalid.ok).toBe(false);
    expect(invalid.attempts[0]!.error).toBe(
      "settings.notification_emails has no valid email addresses",
    );
    expect(invalid.attempts[1]).toMatchObject({
      kind: "order_customer",
      status: "already_sent",
    });
    expect(second.calls).toHaveLength(0);

    const logs = await logsFor(order.id);
    expect(logs.filter((log) => log.kind === "order_owner")).toHaveLength(2);
    expect(
      logs
        .filter((log) => log.kind === "order_owner")
        .every((log) => log.status === "failed" && log.recipient === UNCONFIGURED_RECIPIENT),
    ).toBe(true);
  });

  it("blocks non-allow-listed recipients in staging (fail closed)", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const stagingEnv: EmailEnv = {
      ...EMAIL_ENV,
      APP_ENV: "staging",
      EMAIL_STAGING_ALLOWLIST: "owner@example.test, Customer@Example.test",
    };

    const allowed = createFakeSender();
    const result = await sendOrderEmails(db, stagingEnv, order.id, { sender: allowed.sender });
    expect(result.ok).toBe(false);
    expect(result.attempts.map((a) => [a.recipient, a.status])).toEqual([
      ["owner@example.test", "sent"],
      ["second-owner@example.test", "failed"],
      ["customer@example.test", "sent"],
    ]);
    expect(result.attempts[1]!.error).toContain("EMAIL_STAGING_ALLOWLIST");
    expect(allowed.calls.map((call) => call.message.to)).toEqual([
      "owner@example.test",
      "customer@example.test",
    ]);

    const blocked = createFakeSender();
    const emptyList = await sendOrderEmails(
      db,
      { ...EMAIL_ENV, APP_ENV: "staging", EMAIL_STAGING_ALLOWLIST: "" },
      order.id,
      { sender: blocked.sender, now: TEST_NOW + 2000 },
    );
    expect(emptyList.ok).toBe(false);
    expect(emptyList.attempts.map((a) => [a.recipient, a.status])).toEqual([
      ["owner@example.test", "already_sent"],
      ["second-owner@example.test", "failed"],
      ["customer@example.test", "already_sent"],
    ]);
    expect(blocked.calls).toHaveLength(0);
  });

  it("reuses pending email_logs rows created by checkout", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const ownerPendingId = "01PENDINGOWNER000000000000001";
    const customerPendingId = "01PENDINGCUSTOMER00000000001";
    await db.insert(emailLogs).values([
      {
        id: ownerPendingId,
        orderId: order.id,
        kind: "order_owner",
        recipient: "owner@example.test",
        status: "pending",
        providerId: null,
        error: null,
        createdAt: TEST_NOW - 1000,
      },
      {
        id: customerPendingId,
        orderId: order.id,
        kind: "order_customer",
        recipient: "customer@example.test",
        status: "pending",
        providerId: null,
        error: null,
        createdAt: TEST_NOW - 1000,
      },
    ]);

    const { sender, calls } = createFakeSender();
    const result = await sendOrderEmails(db, EMAIL_ENV, order.id, {
      sender,
      now: TEST_NOW + 1000,
    });

    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(3);
    const logs = await logsFor(order.id);
    expect(logs).toHaveLength(3);
    expect(logs.some((log) => log.status === "pending")).toBe(false);
    expect(logs.find((log) => log.id === ownerPendingId)).toMatchObject({
      status: "sent",
      kind: "order_owner",
      recipient: "owner@example.test",
    });
    expect(logs.find((log) => log.id === customerPendingId)).toMatchObject({
      status: "sent",
      kind: "order_customer",
      recipient: "customer@example.test",
    });
  });

  it("does not send duplicates when called again after a successful send", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const { sender, calls } = createFakeSender();

    const first = await sendOrderEmails(db, EMAIL_ENV, order.id, { sender });
    expect(first.ok).toBe(true);
    expect(calls).toHaveLength(3);

    const second = await sendOrderEmails(db, EMAIL_ENV, order.id, {
      sender,
      now: TEST_NOW + 5000,
    });
    expect(second.ok).toBe(true);
    expect(second.attempts.map((a) => a.status)).toEqual([
      "already_sent",
      "already_sent",
      "already_sent",
    ]);
    expect(calls).toHaveLength(3);
    expect(await logsFor(order.id)).toHaveLength(3);
  });

  it("returns ORDER_NOT_FOUND without throwing", async () => {
    const { sender, calls } = createFakeSender();
    const result = await sendOrderEmails(db, EMAIL_ENV, "01MISSINGORDER0000000000000", {
      sender,
    });
    expect(result).toMatchObject({
      ok: false,
      error: "ORDER_NOT_FOUND",
      attempts: [],
      orderNumber: null,
    });
    expect(calls).toHaveLength(0);
  });
});

describe("resendOrderEmails", () => {
  it("sends fresh copies with new log rows and new idempotency keys", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const { sender, calls } = createFakeSender();

    const initial = await sendOrderEmails(db, EMAIL_ENV, order.id, { sender });
    expect(initial.ok).toBe(true);
    const initialKeys = calls.map((call) => call.options.idempotencyKey);
    const initialLogIds = (await logsFor(order.id)).map((log) => log.id);

    const resent = await resendOrderEmails(db, EMAIL_ENV, order.id, {
      sender,
      now: TEST_NOW + 10_000,
    });
    expect(resent.ok).toBe(true);
    expect(resent.attempts.map((a) => a.status)).toEqual(["sent", "sent", "sent"]);
    expect(calls).toHaveLength(6);
    const resendKeys = calls.slice(3).map((call) => call.options.idempotencyKey);
    expect(resendKeys.every((key) => key.startsWith("order-email/resend/"))).toBe(true);
    expect(resendKeys.some((key) => initialKeys.includes(key))).toBe(false);

    const allLogs = await logsFor(order.id);
    expect(allLogs).toHaveLength(6);
    const newLogIds = allLogs.map((log) => log.id).filter((id) => !initialLogIds.includes(id));
    expect(newLogIds).toHaveLength(3);
    expect(allLogs.every((log) => log.status === "sent")).toBe(true);

    const customerOnly = createFakeSender();
    const resendCustomer = await resendOrderEmails(db, EMAIL_ENV, order.id, {
      sender: customerOnly.sender,
      kinds: ["order_customer"],
      now: TEST_NOW + 20_000,
    });
    expect(resendCustomer.ok).toBe(true);
    expect(resendCustomer.attempts.map((a) => [a.kind, a.recipient, a.status])).toEqual([
      ["order_customer", "customer@example.test", "sent"],
    ]);
    expect(customerOnly.calls).toHaveLength(1);
    expect(await logsFor(order.id)).toHaveLength(7);
  });

  it("records a failed resend attempt and still does not throw", async () => {
    const order = await placeTestOrder({ email: "customer@example.test" });
    const { sender } = createFakeSender();
    await sendOrderEmails(db, EMAIL_ENV, order.id, { sender });

    const failing = createFakeSender({
      fail: () => "rate limited",
    });
    const result = await resendOrderEmails(db, EMAIL_ENV, order.id, {
      sender: failing.sender,
      kinds: ["order_customer"],
      now: TEST_NOW + 10_000,
    });
    expect(result.ok).toBe(false);
    expect(result.attempts[0]).toMatchObject({ status: "failed", error: "rate limited" });
    const logs = await logsFor(order.id);
    expect(logs).toHaveLength(4);
    expect(logs.filter((log) => log.status === "sent")).toHaveLength(3);
    expect(logs.filter((log) => log.status === "failed")).toHaveLength(1);
  });

  it("skips the customer resend when the order has no customer email", async () => {
    const order = await placeTestOrder();
    const { sender, calls } = createFakeSender();
    const result = await resendOrderEmails(db, EMAIL_ENV, order.id, { sender });
    expect(result.ok).toBe(true);
    expect(result.attempts.map((a) => [a.kind, a.status])).toEqual([
      ["order_owner", "sent"],
      ["order_owner", "sent"],
      ["order_customer", "skipped"],
    ]);
    expect(calls).toHaveLength(2);
  });
});
