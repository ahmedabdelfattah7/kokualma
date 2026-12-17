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
    CHECKOUT_RATE_LIMITER?: { limit(input: { key: string }): Promise<{ success: boolean }> };
  }
}

export {};
