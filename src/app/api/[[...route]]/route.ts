import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidateTag } from "next/cache";
import { createApp } from "@/server/app";

export const dynamic = "force-dynamic";

function getApp() {
  return createApp({
    revalidateProducts: () => {
      // External route handler: expire immediately so the next request is a fresh cache fill.
      revalidateTag("products", { expire: 0 });
    },
  });
}

async function handler(request: Request): Promise<Response> {
  const { env, ctx } = await getCloudflareContext({ async: true });
  const app = getApp();
  return app.fetch(request, env as unknown as CloudflareEnv, ctx);
}

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
  handler as OPTIONS,
};
