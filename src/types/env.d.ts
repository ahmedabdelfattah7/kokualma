import type { D1Database, Fetcher, KVNamespace } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    NEXT_TAG_CACHE_D1: D1Database;
    NEXT_INC_CACHE_KV: KVNamespace;
    IMAGES: KVNamespace;
    ASSETS: Fetcher;
    APP_ENV?: string;
    REVALIDATE_TOKEN?: string;
    ADMIN_LOCAL_BYPASS?: string;
    /** Cloudflare Access, e.g. myteam.cloudflareaccess.com and the application AUD tag. */
    ACCESS_TEAM_DOMAIN?: string;
    ACCESS_AUD?: string;
    /** Comma-separated admin emails. Kept out of git. */
    ADMIN_EMAILS?: string;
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
