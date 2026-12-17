export const EMAIL_KINDS = ["order_owner", "order_customer"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];

export type EmailAttemptStatus = "sent" | "failed" | "skipped" | "already_sent";

/** Runtime configuration read from Cloudflare env / `.dev.vars` (never hard-coded). */
export interface EmailEnv {
  APP_ENV?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  EMAIL_REPLY_TO?: string;
  EMAIL_STAGING_ALLOWLIST?: string;
  SITE_URL?: string;
}

export interface EmailMessage {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendOptions {
  /** Sent as the `Idempotency-Key` header to Resend (max 256 chars, expires after 24h). */
  idempotencyKey: string;
}

export interface EmailSendResult {
  /** Provider message id (Resend email id). */
  id: string;
}

/** Minimal email transport contract so production uses Resend and tests use a fake sender. */
export interface EmailSender {
  send(message: EmailMessage, options: EmailSendOptions): Promise<EmailSendResult>;
}

export interface EmailAttemptResult {
  kind: EmailKind;
  recipient: string;
  status: EmailAttemptStatus;
  logId: string | null;
  providerId?: string;
  error?: string;
}

export interface OrderEmailsResult {
  ok: boolean;
  orderId: string;
  orderNumber: string | null;
  attempts: EmailAttemptResult[];
  /** Set only when the whole call failed before any attempt (e.g. order not found). */
  error?: string;
}

export interface SendOrderEmailOptions {
  /** Injected in tests with a fake sender; production uses Resend REST. */
  sender?: EmailSender;
  /** Clock override for tests. */
  now?: number;
  /** Overrides SITE_URL (used for the admin link in the owner email). */
  siteUrl?: string;
}

export interface ResendOrderEmailOptions extends SendOrderEmailOptions {
  /** Which emails to resend; defaults to both owner and customer. */
  kinds?: readonly EmailKind[];
}
