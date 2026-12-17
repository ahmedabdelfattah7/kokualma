import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:test";
import { newsletterSubscribers, settings } from "@/db/schema";
import { createApp } from "@/server/app";
import { sendContactMessage } from "@/server/email/contact";
import { testDb } from "../helpers";

const bindings = { DB: env.DB, APP_ENV: "test" } as unknown as CloudflareEnv;
const post = (path: string, body: unknown) =>
  createApp().fetch(
    new Request(`http://localhost/api/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    bindings,
  );
const message = { name: "Test", contact: "test@example.test", message: "A test message here." };

beforeEach(async () => {
  await testDb().delete(newsletterSubscribers);
  await testDb().delete(settings);
});

describe("public forms", () => {
  it("subscribes once, only with consent", async () => {
    expect((await post("newsletter", { email: "a@example.test" })).status).toBe(400);
    const body = { email: "a@example.test", consent: true };
    expect((await post("newsletter", body)).status).toBe(200);
    expect((await post("newsletter", body)).status).toBe(200);
    expect(await testDb().select().from(newsletterSubscribers)).toHaveLength(1);
  });

  it("says so when a contact message cannot be delivered", async () => {
    expect((await post("contact", message)).status).toBe(503);
  });

  it("sends the message to the owner", async () => {
    await testDb()
      .insert(settings)
      .values({ key: "notification_emails", value: "owner@example.test", updatedAt: 0 });
    const send = vi.fn(async () => ({ id: "1" }));
    const configured = { ...bindings, EMAIL_FROM: "shop@example.test" } as CloudflareEnv;
    expect(await sendContactMessage(testDb(), configured, message, { send })).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
