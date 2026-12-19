import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createApp } from "@/server/app";

describe("checkout options", () => {
  it("lists governorates and always offers cash on delivery", async () => {
    const response = await createApp().request("/api/checkout/options", {}, env);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const body = (await response.json()) as { governorates: unknown[]; methods: string[] };
    expect(Array.isArray(body.governorates)).toBe(true);
    expect(body.methods[0]).toBe("cod");
  });

  it("has no WhatsApp number until the owner sets one, then gives wa.me digits", async () => {
    const app = createApp();
    const none = await app.request("/api/store-info", {}, env);
    expect(await none.json()).toEqual({ whatsapp: null });
    await env.DB.prepare(
      "INSERT INTO settings (key, value, updated_at) VALUES ('whatsapp_number', '0100 000 0000', 1)",
    ).run();
    const set = await app.request("/api/store-info", {}, env);
    expect(await set.json()).toEqual({ whatsapp: "201000000000" });
    await env.DB.prepare(
      "UPDATE settings SET value = '0044 7700 900123' WHERE key = 'whatsapp_number'",
    ).run();
    const abroad = await app.request("/api/store-info", {}, env);
    expect(await abroad.json()).toEqual({ whatsapp: "447700900123" });
    await env.DB.prepare("DELETE FROM settings WHERE key = 'whatsapp_number'").run();
  });
});
