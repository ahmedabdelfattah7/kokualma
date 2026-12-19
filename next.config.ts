import type { NextConfig } from "next";
import { OLD_URL_REDIRECTS } from "./src/lib/redirects";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=300" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Set at build time for staging (see the deploy:staging script); production must not have it.
  ...(process.env.SITE_NOINDEX === "true"
    ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The round "N" badge shown only by the local dev server.
  devIndicators: false,
  experimental: { globalNotFound: true },
  async redirects() {
    return [
      ...OLD_URL_REDIRECTS,
      // English lives at the plain address; /en is only the internal page folder.
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      // Runs after real files and fixed routes, before the [locale] folder is matched.
      afterFiles: [
        { source: "/", destination: "/en" },
        {
          source: "/:path((?!(?:en|ar|admin|api|images|_next)(?:/|$)).*)",
          destination: "/en/:path",
        },
      ],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;

// Enables Cloudflare bindings (D1, R2, vars) in `next dev` via Wrangler's local platform proxy.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
