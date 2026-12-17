import type { R2Bucket } from "@cloudflare/workers-types";
import { isImageObjectKey } from "@/lib/images";

export const IMAGE_CACHE_CONTROL = "public, max-age=31536000, immutable";

const NOT_FOUND_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

/** Serves one generated WebP variant from the IMAGES R2 bucket with long-lived caching. */
export async function serveImage(bucket: R2Bucket, key: string): Promise<Response> {
  if (!isImageObjectKey(key)) {
    return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  const object = await bucket.get(key);
  if (!object) {
    return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  const headers = new Headers();
  headers.set("Content-Type", object.httpMetadata?.contentType ?? "image/webp");
  headers.set("Cache-Control", IMAGE_CACHE_CONTROL);
  headers.set("ETag", object.httpEtag);
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(object.body as unknown as BodyInit, { status: 200, headers });
}
