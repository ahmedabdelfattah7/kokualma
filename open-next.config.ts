import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * Catalogue caching (see KUKOALMA_AGENT_PLAN.md §3.3):
 * - KV incremental cache (never the read-only static-assets cache, which cannot revalidate).
 *   KV instead of R2 because R2 needs a payment card. KV is eventually consistent, so a
 *   change can take about a minute to show everywhere.
 * - D1 tag cache for on-demand revalidation.
 * - No Durable Object queue: OpenNext's caching docs state the queue is only needed for
 *   time-based revalidation, and this project uses on-demand revalidation only.
 * - No cache purge component: it only applies to a custom domain / Cache API; we do not use
 *   the regional cache in Phase 0. Revisit in Phase 7 if the regional cache is enabled.
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  enableCacheInterception: false,
});
