import type { EmailMessage, EmailSendOptions, EmailSendResult, EmailSender } from "./types";

export const RESEND_API_URL = "https://api.resend.com/emails";
const MAX_ERROR_LENGTH = 300;

function extractProviderMessage(parsed: unknown): string | null {
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Record<string, unknown>;
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message.trim();
  }
  if (typeof record.error === "string" && record.error.trim()) {
    return record.error.trim();
  }
  if (record.error && typeof record.error === "object") {
    const nested = record.error as Record<string, unknown>;
    if (typeof nested.message === "string" && nested.message.trim()) {
      return nested.message.trim();
    }
  }
  if (typeof record.name === "string" && record.name.trim()) {
    return record.name.trim();
  }
  return null;
}

function truncate(value: string): string {
  return value.length > MAX_ERROR_LENGTH ? `${value.slice(0, MAX_ERROR_LENGTH)}…` : value;
}

/**
 * Resend REST sender (https://resend.com/docs/api-reference/emails/send-email).
 * Uses plain fetch so no React rendering or SDK runs in the Worker.
 * Never logs the API key or message body.
 */
export function createResendSender(apiKey: string, fetchImpl: typeof fetch = fetch): EmailSender {
  return {
    async send(message: EmailMessage, options: EmailSendOptions): Promise<EmailSendResult> {
      if (!apiKey.trim()) {
        throw new Error("RESEND_API_KEY is not configured");
      }
      if (!options.idempotencyKey || options.idempotencyKey.length > 256) {
        throw new Error("Email idempotency key must be between 1 and 256 characters");
      }

      const body: Record<string, unknown> = {
        from: message.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      };
      if (message.replyTo) body.reply_to = message.replyTo;

      let response: Response;
      try {
        response = await fetchImpl(RESEND_API_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey.trim()}`,
            "Content-Type": "application/json",
            "Idempotency-Key": options.idempotencyKey,
          },
          body: JSON.stringify(body),
        });
      } catch {
        throw new Error("Could not reach the email provider");
      }

      const raw = await response.text().catch(() => "");
      let parsed: unknown = null;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        parsed = null;
      }

      if (!response.ok) {
        const providerMessage = extractProviderMessage(parsed);
        throw new Error(
          truncate(providerMessage ?? `Email provider returned HTTP ${response.status}`),
        );
      }

      const id =
        parsed && typeof parsed === "object" && "id" in parsed
          ? (parsed as { id?: unknown }).id
          : undefined;
      if (typeof id !== "string" || !id.trim()) {
        throw new Error("Email provider response did not include a message id");
      }
      return { id: id.trim() };
    },
  };
}
