import type { D1Database, Fetcher, R2Bucket } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    NEXT_TAG_CACHE_D1: D1Database;
    NEXT_INC_CACHE_R2_BUCKET: R2Bucket;
    IMAGES: R2Bucket;
    ASSETS: Fetcher;
    APP_ENV?: string;
    REVALIDATE_TOKEN?: string;
    ADMIN_LOCAL_BYPASS?: string;
    TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
    CART_QUOTE_RATE_LIMITER?: { limit(input: { key: string }): Promise<{ success: boolean }> };
    CHECKOUT_RATE_LIMITER?: { limit(input: { key: string }): Promise<{ success: boolean }> };
    /** Email (plan §12). Empty locally: no email is sent and logs are marked failed. */
    RESEND_API_KEY?: string;
    EMAIL_FROM?: string;
    EMAIL_REPLY_TO?: string;
    /** Comma-separated test addresses; required for any send when APP_ENV=staging. */
    EMAIL_STAGING_ALLOWLIST?: string;
    /** Public origin for links in emails (staging URL etc.); defaults to https://kukoalma.com. */
    SITE_URL?: string;
  }
}

export {};
