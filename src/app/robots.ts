import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

/**
 * TODO(owner): may AI companies train on the site? Until decided, training crawlers are
 * blocked and AI *search* crawlers are allowed (GEO_PLAN.md).
 */
const ALLOW_AI_TRAINING = false;

const PRIVATE_PATHS = [
  "/admin",
  "/api",
  "/cart",
  "/checkout",
  "/order",
  "/ar/cart",
  "/ar/checkout",
  "/ar/order",
];
const AI_SEARCH_BOTS = ["OAI-SearchBot", "PerplexityBot"];
const AI_TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended"];

export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_NOINDEX === "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      { userAgent: ["*", ...AI_SEARCH_BOTS], allow: "/", disallow: PRIVATE_PATHS },
      ALLOW_AI_TRAINING
        ? { userAgent: AI_TRAINING_BOTS, allow: "/", disallow: PRIVATE_PATHS }
        : { userAgent: AI_TRAINING_BOTS, disallow: "/" },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
