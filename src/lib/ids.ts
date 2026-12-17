import { ulid } from "ulid";

/** Sortable ULID identifier for all database rows. */
export function newId(now: number = Date.now()): string {
  return ulid(now);
}

/** 192-bit random, URL-safe token for public order confirmation links. */
export function newPublicToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const b of bytes) hex += b.toString(16).padStart(2, "0");
  return hex;
}

/** SHA-256 hex digest using Web Crypto (available in Workers and Node 20+). */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
