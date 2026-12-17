import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import type { D1Database } from "@cloudflare/workers-types";
import * as schema from "./schema";

export type Database = DrizzleD1Database<typeof schema>;

export function createDb(d1: D1Database): Database {
  return drizzle(d1, { schema });
}

/** Request-scoped Cloudflare bindings (works in Workers and in `next dev` via OpenNext). */
export async function getEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as CloudflareEnv;
}

/** Server Components and server code read D1 directly through this helper. */
export async function getDb(): Promise<Database> {
  const env = await getEnv();
  return createDb(env.DB);
}
