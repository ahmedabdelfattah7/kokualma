import type { KVNamespace } from "@cloudflare/workers-types";
import { isImageObjectKey } from "@/lib/images";

export const IMAGE_CACHE_CONTROL = "public, max-age=31536000, immutable";

const NOT_FOUND_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

/** Serves one generated image variant from the IMAGES KV namespace with long-lived caching. */
export async function serveImage(store: KVNamespace, key: string): Promise<Response> {
  if (!isImageObjectKey(key)) {
    return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  const { value, metadata } = await store.getWithMetadata<{ contentType?: string }>(key, {
    type: "stream",
    // Keys are never rewritten in place, so edge locations may keep them for a day.
    cacheTtl: 86_400,
  });
  if (!value) {
    return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  const headers = new Headers();
  headers.set("Content-Type", metadata?.contentType ?? "image/webp");
  headers.set("Cache-Control", IMAGE_CACHE_CONTROL);
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(value as unknown as BodyInit, { status: 200, headers });
}
