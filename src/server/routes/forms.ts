import { Hono } from "hono";
import type { z } from "zod";
import { createDb } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { newId } from "@/lib/ids";
import { contactSchema, newsletterSchema } from "@/lib/schemas/forms";
import { sendContactMessage } from "../email/contact";
import { CheckoutError } from "../services/checkout";
import { enforceRateLimit, verifyTurnstile } from "../services/protect";
import type { AppEnv } from "./checkout";

export const formRoutes = new Hono<AppEnv>();

const invalid = {
  error: { code: "VALIDATION_ERROR", message: "Please check the form and try again." },
};

async function protectedBody<T extends z.ZodType<{ turnstileToken?: string }>>(
  env: CloudflareEnv,
  request: Request,
  schema: T,
): Promise<z.infer<T> | null> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return null;
  const ip = request.headers.get("cf-connecting-ip") ?? undefined;
  await enforceRateLimit(env, ip ?? "unknown");
  await verifyTurnstile(env, parsed.data.turnstileToken, ip);
  return parsed.data;
}

formRoutes.onError((err, c) => {
  if (err instanceof CheckoutError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  throw err;
});

formRoutes.post("/newsletter", async (c) => {
  const data = await protectedBody(c.env, c.req.raw, newsletterSchema);
  if (!data) return c.json(invalid, 400);
  // The same answer whether or not the address was already there.
  await createDb(c.env.DB)
    .insert(newsletterSubscribers)
    .values({ id: newId(), email: data.email.toLowerCase(), consentedAt: Date.now() })
    .onConflictDoNothing();
  return c.json({ ok: true });
});

formRoutes.post("/contact", async (c) => {
  const data = await protectedBody(c.env, c.req.raw, contactSchema);
  if (!data) return c.json(invalid, 400);
  const sent = await sendContactMessage(createDb(c.env.DB), c.env, data);
  if (!sent) {
    return c.json(
      {
        error: {
          code: "NOT_AVAILABLE",
          message: "We could not send your message. Please reach us on Instagram.",
        },
      },
      503,
    );
  }
  return c.json({ ok: true });
});
