import { describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:test";
import { createApp } from "@/server/app";
import { IDS } from "../helpers";

function testEnv(): CloudflareEnv {
  return {
    DB: env.DB,
    APP_ENV: "test",
    REVALIDATE_TOKEN: "test-revalidate-token",
  } as unknown as CloudflareEnv;
}

function jsonRequest(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("API prototype", () => {
  it("GET /api/health responds with the environment", async () => {
    const app = createApp();
    const res = await app.fetch(new Request("http://localhost/api/health"), testEnv());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, env: "test" });
  });

  it("returns a JSON error envelope for unknown routes", async () => {
    const app = createApp();
    const res = await app.fetch(new Request("http://localhost/api/nope"), testEnv());
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Resource not found." },
    });
  });

  it("returns 400 INVALID_JSON for malformed bodies", async () => {
    const app = createApp();
    const res = await app.fetch(
      new Request("http://localhost/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not json",
      }),
      testEnv(),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: "INVALID_JSON", message: "Request body must be valid JSON." },
    });
  });

  it("returns 400 VALIDATION_ERROR with field errors and no stack trace", async () => {
    const app = createApp();
    const res = await app.fetch(
      jsonRequest("/api/checkout", {
        idempotencyKey: "short",
        expectedTotal: -1,
        items: [],
        customer: {},
      }),
      testEnv(),
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: { code: string; message: string; fields: { path: string }[] };
    };
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.fields.length).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain("stack");
  });

  it("returns 409 PRODUCT_UNAVAILABLE from checkout for an inactive product", async () => {
    const app = createApp();
    const res = await app.fetch(
      jsonRequest("/api/checkout", {
        idempotencyKey: "test-idempotency-key-0001",
        expectedTotal: 55000,
        items: [{ productId: IDS.inactive, quantity: 1 }],
        customer: {
          name: "Test Customer",
          phone: "01012345678",
          governorate: "Cairo",
          city: "Test City",
          address: "1 Test Street, Test District",
        },
      }),
      testEnv(),
    );
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("PRODUCT_UNAVAILABLE");
  });

  it("protects the prototype revalidation endpoint with a token", async () => {
    const revalidateProducts = vi.fn();
    const app = createApp({ revalidateProducts });

    const missing = await app.fetch(
      new Request("http://localhost/api/prototype/revalidate", { method: "POST" }),
      testEnv(),
    );
    expect(missing.status).toBe(403);

    const wrong = await app.fetch(
      new Request("http://localhost/api/prototype/revalidate", {
        method: "POST",
        headers: { "x-revalidate-token": "wrong-token" },
      }),
      testEnv(),
    );
    expect(wrong.status).toBe(403);
    expect(revalidateProducts).not.toHaveBeenCalled();

    const ok = await app.fetch(
      new Request("http://localhost/api/prototype/revalidate", {
        method: "POST",
        headers: { "x-revalidate-token": "test-revalidate-token" },
      }),
      testEnv(),
    );
    expect(ok.status).toBe(200);
    expect(revalidateProducts).toHaveBeenCalledTimes(1);
    expect(await ok.json()).toMatchObject({ revalidated: true, tag: "products" });
  });

  it("fails closed when REVALIDATE_TOKEN is missing", async () => {
    const revalidateProducts = vi.fn();
    const app = createApp({ revalidateProducts });
    const noTokenEnv = { DB: env.DB, APP_ENV: "test" } as unknown as CloudflareEnv;
    const res = await app.fetch(
      new Request("http://localhost/api/prototype/revalidate", {
        method: "POST",
        headers: { "x-revalidate-token": "" },
      }),
      noTokenEnv,
    );
    expect(res.status).toBe(403);
    expect(revalidateProducts).not.toHaveBeenCalled();
  });
});

describe("API hardening", () => {
  it("rejects oversized bodies with 413", async () => {
    const app = createApp();
    const res = await app.fetch(
      jsonRequest("/api/checkout", { pad: "x".repeat(70 * 1024) }),
      testEnv(),
    );
    expect(res.status).toBe(413);
    expect((await res.json()) as { error: { code: string } }).toMatchObject({
      error: { code: "PAYLOAD_TOO_LARGE" },
    });
  });

  it("marks API responses no-store", async () => {
    const app = createApp();
    const res = await app.fetch(new Request("http://localhost/api/health"), testEnv());
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("rate limits /api/cart/validate", async () => {
    const app = createApp();
    const limited = {
      ...testEnv(),
      CART_QUOTE_RATE_LIMITER: { limit: async () => ({ success: false }) },
    } as unknown as CloudflareEnv;
    const res = await app.fetch(
      jsonRequest("/api/cart/validate", { items: [{ productId: "x", quantity: 1 }] }),
      limited,
    );
    expect(res.status).toBe(429);
  });

  it("lets a photo-sized upload reach the admin routes", async () => {
    const app = createApp();
    const form = new FormData();
    form.set("w400", new Blob([new Uint8Array(300 * 1024)]), "photo.webp");
    const res = await app.fetch(
      new Request("http://localhost/api/admin/products/x/images", { method: "POST", body: form }),
      testEnv(),
    );
    // 403 = it got as far as the admin sign-in check, instead of being cut off as too large.
    expect(res.status).toBe(403);
  });
});
