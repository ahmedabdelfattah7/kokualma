import { z } from "zod";
import type { EmailEnv } from "./types";

export const DEFAULT_SITE_URL = "https://kukoalma.com";
export const NOTIFICATION_EMAILS_SETTING = "notification_emails";
export const STORE_NAME_SETTING = "store_name";
export const DEFAULT_STORE_NAME = "KUKO ALMA";
export const UNCONFIGURED_RECIPIENT = "(not configured)";

const emailSchema = z.email().max(254);
const emailListSplit = /[,;\n]+/;

export interface ResolvedEmailConfig {
  appEnv: string;
  apiKey: string;
  from: string;
  replyTo: string;
  siteUrl: string;
  stagingAllowlist: string[];
}

export function normalizeEmail(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  return emailSchema.safeParse(trimmed).success ? trimmed : null;
}

/** Parses a comma/semicolon/newline separated recipient list into unique valid lowercase emails. */
export function parseEmailRecipients(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(emailListSplit)) {
    const email = normalizeEmail(part);
    if (!email || seen.has(email)) continue;
    seen.add(email);
    result.push(email);
  }
  return result;
}

export function resolveEmailConfig(env: EmailEnv): ResolvedEmailConfig {
  return {
    appEnv: (env.APP_ENV ?? "").trim().toLowerCase(),
    apiKey: (env.RESEND_API_KEY ?? "").trim(),
    from: (env.EMAIL_FROM ?? "").trim(),
    replyTo: (env.EMAIL_REPLY_TO ?? "").trim(),
    siteUrl: ((env.SITE_URL ?? "").trim() || DEFAULT_SITE_URL).replace(/\/+$/, ""),
    stagingAllowlist: parseEmailRecipients(env.EMAIL_STAGING_ALLOWLIST ?? ""),
  };
}

/**
 * Staging sends only to allow-listed test addresses (plan §12). An empty allow-list
 * blocks every recipient (fail closed) so staging can never email a real customer.
 */
export function stagingBlockReason(config: ResolvedEmailConfig, recipient: string): string | null {
  if (config.appEnv !== "staging") return null;
  const normalized = recipient.trim().toLowerCase();
  if (config.stagingAllowlist.includes(normalized)) return null;
  return "Recipient is not in EMAIL_STAGING_ALLOWLIST (staging sends only to allow-listed test addresses)";
}

export function adminOrderUrl(siteUrl: string, orderId: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/admin/orders/${encodeURIComponent(orderId)}`;
}
