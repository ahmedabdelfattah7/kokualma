/** Canonical public site origin used for metadata, JSON-LD and Open Graph URLs. */
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kukoalma.com").replace(/\/+$/, "");
}
