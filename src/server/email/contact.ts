import { eq } from "drizzle-orm";
import type { Database } from "@/db";
import { settings } from "@/db/schema";
import { newId } from "@/lib/ids";
import type { ContactInput } from "@/lib/schemas/forms";
import {
  NOTIFICATION_EMAILS_SETTING,
  parseEmailRecipients,
  resolveEmailConfig,
  stagingBlockReason,
} from "./config";
import { createResendSender } from "./resend";
import { escapeHtml } from "./templates";
import type { EmailSender } from "./types";

/** Forwards a contact-form message to the owner. Returns false when nothing was delivered. */
export async function sendContactMessage(
  db: Database,
  env: CloudflareEnv,
  input: ContactInput,
  sender?: EmailSender,
): Promise<boolean> {
  const config = resolveEmailConfig(env);
  const row = (
    await db.select().from(settings).where(eq(settings.key, NOTIFICATION_EMAILS_SETTING)).limit(1)
  )[0];
  const recipients = parseEmailRecipients(row?.value ?? "");
  const transport = sender ?? (config.apiKey ? createResendSender(config.apiKey) : null);
  if (!transport || !config.from || recipients.length === 0) return false;

  const text = `From: ${input.name}\nContact: ${input.contact}\n\n${input.message}`;
  let delivered = false;
  for (const to of recipients) {
    if (stagingBlockReason(config, to)) continue;
    try {
      await transport.send(
        {
          from: config.from,
          to,
          subject: "KUKO ALMA contact form",
          text,
          html: `<pre style="white-space:pre-wrap">${escapeHtml(text)}</pre>`,
        },
        { idempotencyKey: `contact/${newId()}` },
      );
      delivered = true;
    } catch {
      console.error("contact_email_failed");
    }
  }
  return delivered;
}
