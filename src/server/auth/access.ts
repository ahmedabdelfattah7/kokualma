/**
 * Admin authentication through Cloudflare Access (plan §3.2). The Worker verifies the
 * Access JWT itself on every admin read and write, and fails closed.
 */
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const remoteKeys = new Map<string, JWTVerifyGetKey>();

function keysFor(issuer: string): JWTVerifyGetKey {
  let keys = remoteKeys.get(issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    remoteKeys.set(issuer, keys);
  }
  return keys;
}

function isLocalBypass(env: CloudflareEnv, host: string): boolean {
  const hostname = host.startsWith("[")
    ? host.slice(0, host.indexOf("]") + 1)
    : host.split(":")[0]!;
  return env.ADMIN_LOCAL_BYPASS === "true" && env.APP_ENV === "local" && LOCAL_HOSTS.has(hostname);
}

/** The signed-in admin's email, or null. */
export async function getAdminEmail(
  env: CloudflareEnv,
  headers: { token: string | null | undefined; host: string | null | undefined },
  keys?: JWTVerifyGetKey,
): Promise<string | null> {
  if (isLocalBypass(env, headers.host ?? "")) return "local-admin@localhost";
  const team = env.ACCESS_TEAM_DOMAIN?.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  const audience = env.ACCESS_AUD?.trim();
  if (!team || !audience || !headers.token) return null;
  const issuer = `https://${team}`;
  try {
    const { payload } = await jwtVerify(headers.token, keys ?? keysFor(issuer), {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    // Second lock behind the Access policy: when a list is configured, only those people.
    const allowed = (env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (!email || (allowed.length > 0 && !allowed.includes(email))) return null;
    return email;
  } catch {
    return null;
  }
}
