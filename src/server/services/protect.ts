import { CheckoutError } from "./checkout";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function isDevEnvironment(env: CloudflareEnv): boolean {
  return env.APP_ENV === "local" || env.APP_ENV === "test";
}

/** Uses the Workers rate-limit binding when configured (keyed by client IP). */
export async function enforceRateLimit(
  env: CloudflareEnv,
  key: string,
  limiter: "CHECKOUT_RATE_LIMITER" | "CART_QUOTE_RATE_LIMITER" = "CHECKOUT_RATE_LIMITER",
): Promise<void> {
  const binding = env[limiter];
  if (!binding) return;
  const { success } = await binding.limit({ key });
  if (!success) {
    throw new CheckoutError(
      "RATE_LIMITED",
      429,
      "Too many attempts. Please wait a minute and try again.",
    );
  }
}

/** Fails closed outside local/test when Turnstile is not configured. */
export async function verifyTurnstile(
  env: CloudflareEnv,
  token: string | undefined,
  ip: string | undefined,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  if (!env.TURNSTILE_SECRET_KEY) {
    if (isDevEnvironment(env)) return;
    throw new CheckoutError(
      "ORDER_NOT_CONFIGURED",
      503,
      "Orders are temporarily unavailable. Please try again shortly.",
    );
  }
  const failed = new CheckoutError(
    "VERIFICATION_FAILED",
    403,
    "We could not confirm you are human. Please try again.",
  );
  if (!token) throw failed;
  const form = new FormData();
  form.set("secret", env.TURNSTILE_SECRET_KEY);
  form.set("response", token);
  if (ip) form.set("remoteip", ip);
  const response = await fetcher(SITEVERIFY_URL, { method: "POST", body: form });
  const result = (await response.json().catch(() => null)) as { success?: boolean } | null;
  if (!result?.success) throw failed;
}
