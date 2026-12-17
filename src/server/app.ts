import { Hono } from "hono";
import { createAdminRoutes } from "./routes/admin";
import { createApiRoutes, type AppEnv } from "./routes/checkout";
import { formRoutes } from "./routes/forms";

export interface AppDeps {
  /** Provided by the Next route handler; kept injectable so tests never import next/cache. */
  revalidateProducts?: () => void | Promise<void>;
}

function tokensMatch(expected: string, received: string): boolean {
  const a = new TextEncoder().encode(expected);
  const b = new TextEncoder().encode(received);
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export function createApp(deps: AppDeps = {}) {
  const app = new Hono<AppEnv>();

  app.route("/api", createApiRoutes(deps));
  app.route("/api", formRoutes);
  app.route("/api/admin", createAdminRoutes(deps));

  // Phase 0 prototype endpoint to prove on-demand revalidation (KUKOALMA_AGENT_PLAN.md §14 (d)).
  // Replaced by authenticated admin revalidation in Phase 4A.
  app.post("/api/prototype/revalidate", async (c) => {
    const expected = c.env.REVALIDATE_TOKEN;
    if (!expected) {
      return c.json(
        { error: { code: "FORBIDDEN", message: "Revalidation is not configured." } },
        403,
      );
    }
    const received = c.req.header("x-revalidate-token") ?? "";
    if (!tokensMatch(expected, received)) {
      return c.json({ error: { code: "FORBIDDEN", message: "Invalid revalidation token." } }, 403);
    }
    if (!deps.revalidateProducts) {
      return c.json(
        { error: { code: "NOT_AVAILABLE", message: "Revalidation is not available here." } },
        503,
      );
    }
    await deps.revalidateProducts();
    return c.json({ revalidated: true, tag: "products", at: Date.now() });
  });

  app.notFound((c) =>
    c.json({ error: { code: "NOT_FOUND", message: "Resource not found." } }, 404),
  );

  app.onError((err, c) => {
    // Never leak stack traces or customer data to clients. Log only the error name.
    console.error("api_error", { name: err.name });
    return c.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong." } }, 500);
  });

  return app;
}
