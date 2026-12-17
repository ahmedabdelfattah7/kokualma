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
});
