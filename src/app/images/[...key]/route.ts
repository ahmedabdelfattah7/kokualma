import { getEnv } from "@/db";
import { serveImage } from "@/server/images";

// Reads the IMAGES KV binding per request; the response sets a long-lived Cache-Control.
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
): Promise<Response> {
  const { key } = await params;
  const env = await getEnv();
  return serveImage(env.IMAGES, key.join("/"));
}
