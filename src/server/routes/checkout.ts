import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { createDb } from "@/db";
import { checkoutRequestSchema } from "@/lib/schemas/checkout";
import { CheckoutError, placeOrder } from "../services/checkout";

export type AppEnv = { Bindings: CloudflareEnv };

export const apiRoutes = new Hono<AppEnv>();

apiRoutes.get("/health", (c) => {
  return c.json({ ok: true, env: c.env.APP_ENV ?? "unknown" });
});

apiRoutes.post("/checkout", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      400,
    );
  }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Please check the highlighted fields and try again.",
          fields: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      400,
    );
  }

  try {
    const db = createDb(c.env.DB);
    const result = await placeOrder(db, parsed.data);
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
