import { asc, eq } from "drizzle-orm";
import { shippingZones } from "@/db/schema";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { createDb } from "@/db";
import { normalizeEgyptianPhone } from "@/lib/phone";
import { cartQuoteRequestSchema, checkoutRequestSchema } from "@/lib/schemas/checkout";
import { sendOrderEmails } from "../email";
import { CheckoutError, placeOrder } from "../services/checkout";
import { enforceRateLimit, verifyTurnstile } from "../services/protect";
import { quoteCart, readSetting, readTransferDestinations } from "../services/quote";

export type AppEnv = { Bindings: CloudflareEnv };

export interface RouteDeps {
  /** Expires cached catalogue pages, e.g. after a product sells out. */
  revalidateProducts?: () => void | Promise<void>;
}

export function createApiRoutes(deps: RouteDeps = {}) {
  const apiRoutes = new Hono<AppEnv>();

  // API responses are per-request data: never cache them.
  // This router is mounted at /api, so these also cover /api/admin/*.
  apiRoutes.use("*", async (c, next) => {
    await next();
    if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  });
  // Public bodies are small JSON; dashboard photo uploads carry up to three 1.5 MB variants.
  const limit = (maxSize: number) =>
    bodyLimit({
      maxSize,
      onError: (c) =>
        c.json(
          { error: { code: "PAYLOAD_TOO_LARGE", message: "Request body is too large." } },
          413,
        ),
    });
  const publicLimit = limit(64 * 1024);
  const adminLimit = limit(5 * 1024 * 1024);
  apiRoutes.use("*", (c, next) =>
    (c.req.path.startsWith("/api/admin/") ? adminLimit : publicLimit)(c, next),
  );

  apiRoutes.get("/health", (c) => {
    return c.json({ ok: true, env: c.env.APP_ENV ?? "unknown" });
  });

  /** What the checkout page needs; kept out of the page so the page itself stays static. */
  apiRoutes.get("/checkout/options", async (c) => {
    const db = createDb(c.env.DB);
    const zones = await db
      .select({
        governorate: shippingZones.governorate,
        governorateAr: shippingZones.governorateAr,
        fee: shippingZones.fee,
      })
      .from(shippingZones)
      .where(eq(shippingZones.isActive, true))
      .orderBy(asc(shippingZones.governorate));
    const transfers = await readTransferDestinations(db);
    c.header("Cache-Control", "no-store");
    return c.json({
      governorates: zones.map((zone) => ({
        name: zone.governorate,
        nameAr: zone.governorateAr,
        deliverable: zone.fee != null,
      })),
      methods: ["cod", ...Object.keys(transfers)],
    });
  });

  /** Public contact details for the phone navigation bar. Null until the owner sets them. */
  apiRoutes.get("/store-info", async (c) => {
    const raw = await readSetting(createDb(c.env.DB), "whatsapp_number");
    const phone = raw ? normalizeEgyptianPhone(raw) : null;
    const digits = phone ? phone.slice(1) : (raw?.replace(/\D/g, "").replace(/^00/, "") ?? "");
    c.header("Cache-Control", "public, max-age=300");
    return c.json({ whatsapp: digits.length >= 8 ? digits : null });
  });

  const invalidJson = {
    error: { code: "INVALID_JSON", message: "Request body must be valid JSON." },
  };

  const validationError = (issues: { path: PropertyKey[]; message: string }[]) => ({
    error: {
      code: "VALIDATION_ERROR",
      message: "Please check the highlighted fields and try again.",
      fields: issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    },
  });

  apiRoutes.post("/cart/validate", async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json(invalidJson, 400);
    }
    const parsed = cartQuoteRequestSchema.safeParse(body);
    if (!parsed.success) return c.json(validationError(parsed.error.issues), 400);
    try {
      await enforceRateLimit(
        c.env,
        c.req.header("cf-connecting-ip") ?? "unknown",
        "CART_QUOTE_RATE_LIMITER",
      );
    } catch (err) {
      if (err instanceof CheckoutError) {
        return c.json({ error: { code: err.code, message: err.message } }, 429);
      }
      throw err;
    }
    const quote = await quoteCart(createDb(c.env.DB), parsed.data);
    if ("error" in quote) {
      return c.json({ error: { code: "INVALID_ITEMS", message: quote.error } }, 400);
    }
    c.header("Cache-Control", "no-store");
    return c.json(quote);
  });

  apiRoutes.post("/checkout", async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json(invalidJson, 400);
    }

    const parsed = checkoutRequestSchema.safeParse(body);
    if (!parsed.success) return c.json(validationError(parsed.error.issues), 400);

    const ip = c.req.header("cf-connecting-ip");
    try {
      await enforceRateLimit(c.env, ip ?? "unknown");
      const db = createDb(c.env.DB);
      const { soldOutSomething, orderId, ...result } = await placeOrder(
        db,
        parsed.data,
        Date.now(),
        () => verifyTurnstile(c.env, parsed.data.turnstileToken, ip),
      );
      if (soldOutSomething) {
        try {
          await deps.revalidateProducts?.();
        } catch {
          console.error("revalidate_failed", { orderNumber: result.orderNumber });
        }
      }
      if (orderId) {
        // After the order is committed; sendOrderEmails records failures and never throws.
        const sending = sendOrderEmails(db, c.env, orderId);
        try {
          c.executionCtx.waitUntil(sending);
        } catch {
          await sending; // No execution context (tests).
        }
      }
      return c.json(result, result.replayed ? 200 : 201);
    } catch (err) {
      if (err instanceof CheckoutError) {
        return c.json(
          {
            error: {
              code: err.code,
              message: err.message,
              ...(err.details ? { details: err.details } : {}),
            },
          },
          err.status as ContentfulStatusCode,
        );
      }
      throw err;
    }
  });

  return apiRoutes;
}
