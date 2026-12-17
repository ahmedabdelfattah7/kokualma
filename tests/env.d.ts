/// <reference types="@cloudflare/vitest-plugin/types" />

import type { D1Migration } from "@cloudflare/vitest-plugin";

declare module "cloudflare:test" {
  interface ProvidedEnv extends CloudflareEnv {
    TEST_MIGRATIONS: D1Migration[];
    APP_ENV: string;
    REVALIDATE_TOKEN: string;
  }
}
