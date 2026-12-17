import { asc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import { emailLogs, orderItems, orders, settings } from "@/db/schema";
import { newId, sha256Hex } from "@/lib/ids";
import { PAYMENT_SETTING_KEYS, type PaymentMethod } from "@/lib/payment";
import {
  DEFAULT_STORE_NAME,
  NOTIFICATION_EMAILS_SETTING,
  STORE_NAME_SETTING,
  UNCONFIGURED_RECIPIENT,
  adminOrderUrl,
  parseEmailRecipients,
  resolveEmailConfig,
  stagingBlockReason,
  type ResolvedEmailConfig,
} from "./config";
import { createResendSender } from "./resend";
import {
  renderCustomerOrderEmail,
  renderOwnerOrderEmail,
  type OrderEmailData,
  type OrderEmailItem,
} from "./templates";
import {
  EMAIL_KINDS,
  type EmailAttemptResult,
  type EmailEnv,
  type EmailKind,
  type EmailMessage,
  type EmailSender,
  type OrderEmailsResult,
  type ResendOrderEmailOptions,
  type SendOrderEmailOptions,
} from "./types";

const MAX_LOG_ERROR_LENGTH = 300;

type EmailLogRow = typeof emailLogs.$inferSelect;

interface LoadedOrder {
  data: OrderEmailData;
  ownerRecipientsRaw: string;
  ownerRecipients: string[];
  existingLogs: EmailLogRow[];
}

function errorMessage(err: unknown): string {
  const parts: string[] = [];
  let current: unknown = err;
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (current instanceof Error) {
      parts.push(current.message);
      current = (current as Error & { cause?: unknown }).cause;
    } else {
      parts.push(String(current));
      break;
    }
  }
  const text = parts.filter(Boolean).join(" | ") || "Unknown email error";
  return text.length > MAX_LOG_ERROR_LENGTH ? `${text.slice(0, MAX_LOG_ERROR_LENGTH)}…` : text;
}

/**
 * Normal sends use a stable key per order/kind/recipient so concurrent duplicate calls
 * (e.g. checkout replay racing ctx.waitUntil) are deduplicated by Resend within 24h.
 * Resends include the new log id so Resend actually delivers a fresh copy.
 */
async function emailIdempotencyKey(
  kind: EmailKind,
  recipient: string,
  orderId: string,
  logId: string,
  isResend: boolean,
): Promise<string> {
  if (isResend) return `order-email/resend/${kind}/${logId}`;
  const recipientHash = (await sha256Hex(recipient.trim().toLowerCase())).slice(0, 32);
  return `order-email/${kind}/${orderId}/${recipientHash}`;
}

async function loadOrder(
  db: Database,
  orderId: string,
  siteUrl: string,
): Promise<LoadedOrder | null> {
  const orderRows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  const order = orderRows[0];
  if (!order) return null;

  const itemRows = await db
    .select({
      name: orderItems.productNameSnapshot,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPriceSnapshot,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.id));

  const settingRows = await db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(
      inArray(settings.key, [
        NOTIFICATION_EMAILS_SETTING,
        STORE_NAME_SETTING,
        ...Object.values(PAYMENT_SETTING_KEYS),
      ]),
    );

  const existingLogs = await db
    .select()
    .from(emailLogs)
    .where(eq(emailLogs.orderId, orderId))
    .orderBy(asc(emailLogs.createdAt), asc(emailLogs.id));

  const settingsByKey = new Map(settingRows.map((row) => [row.key, row.value]));
  const storeName = settingsByKey.get(STORE_NAME_SETTING)?.trim() || DEFAULT_STORE_NAME;
  const ownerRecipientsRaw = settingsByKey.get(NOTIFICATION_EMAILS_SETTING) ?? "";
  const ownerRecipients = parseEmailRecipients(ownerRecipientsRaw);

  const paymentMethod = order.paymentMethod as PaymentMethod;
  const paymentDestination =
    paymentMethod === "cod"
      ? null
      : settingsByKey.get(PAYMENT_SETTING_KEYS[paymentMethod])?.trim() || null;

  const items: OrderEmailItem[] = itemRows.map((row) => ({
    name: row.name,
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    lineTotal: row.lineTotal,
  }));

  const data: OrderEmailData = {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    createdAt: order.createdAt,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail?.trim().toLowerCase() || null,
    governorate: order.governorate,
    city: order.city,
    address: order.address,
    notes: order.notes,
    subtotal: order.subtotal,
    discountTotal: order.discountTotal,
    shippingFee: order.shippingFee,
    total: order.total,
    couponCode: order.couponCode,
    paymentMethod,
    paymentDestination,
    items,
    storeName,
    siteUrl,
    adminOrderUrl: adminOrderUrl(siteUrl, order.id),
  };

  return { data, ownerRecipientsRaw, ownerRecipients, existingLogs };
}

interface AttemptContext {
  db: Database;
  orderId: string;
  config: ResolvedEmailConfig;
  sender: EmailSender | null;
  senderConfigError: string | null;
  isResend: boolean;
  now: number;
}

async function insertPendingLog(
  ctx: AttemptContext,
  kind: EmailKind,
  recipient: string,
): Promise<string> {
  const id = newId(ctx.now);
  await ctx.db.insert(emailLogs).values({
    id,
    orderId: ctx.orderId,
    kind,
    recipient,
    status: "pending",
    providerId: null,
    error: null,
    createdAt: ctx.now,
  });
  return id;
}

async function recordFailedLog(
  ctx: AttemptContext,
  kind: EmailKind,
  recipient: string,
  error: string,
): Promise<EmailAttemptResult> {
  try {
    const logId = await insertPendingLog(ctx, kind, recipient);
    await ctx.db
      .update(emailLogs)
      .set({ status: "failed", providerId: null, error })
      .where(eq(emailLogs.id, logId));
    return { kind, recipient, status: "failed", logId, error };
  } catch (err) {
    return {
      kind,
      recipient,
      status: "failed",
      logId: null,
      error: `${error}; could not write email log: ${errorMessage(err)}`,
    };
  }
}

async function deliver(
  ctx: AttemptContext,
  existingLogs: readonly EmailLogRow[],
  kind: EmailKind,
  recipient: string,
  message: EmailMessage,
): Promise<EmailAttemptResult> {
  const matching = existingLogs.filter(
    (log) => log.kind === kind && log.recipient.trim().toLowerCase() === recipient.toLowerCase(),
  );

  // Calling sendOrderEmails again (e.g. checkout replay) must not duplicate a delivered email.
  if (!ctx.isResend) {
    const sentLog = [...matching].reverse().find((log) => log.status === "sent");
    if (sentLog) {
      return {
        kind,
        recipient,
        status: "already_sent",
        logId: sentLog.id,
        providerId: sentLog.providerId ?? undefined,
      };
    }
  }

  let logId: string;
  try {
    if (!ctx.isResend) {
      const pendingLog = [...matching].reverse().find((log) => log.status === "pending");
      logId = pendingLog ? pendingLog.id : await insertPendingLog(ctx, kind, recipient);
    } else {
      // A resend is always a new attempt with its own log row and idempotency key.
      logId = await insertPendingLog(ctx, kind, recipient);
    }
  } catch (err) {
    return {
      kind,
      recipient,
      status: "failed",
      logId: null,
      error: `Could not record email log: ${errorMessage(err)}`,
    };
  }

  let status: "sent" | "failed" = "failed";
  let providerId: string | null = null;
  let failure: string | undefined;

  try {
    if (!ctx.config.from) {
      throw new Error("EMAIL_FROM is not configured");
    }
    const blocked = stagingBlockReason(ctx.config, recipient);
    if (blocked) throw new Error(blocked);
    if (!ctx.sender) {
      throw new Error(ctx.senderConfigError ?? "RESEND_API_KEY is not configured");
    }
    const sent = await ctx.sender.send(message, {
      idempotencyKey: await emailIdempotencyKey(kind, recipient, ctx.orderId, logId, ctx.isResend),
    });
    status = "sent";
    providerId = sent.id;
  } catch (err) {
    failure = errorMessage(err);
  }

  try {
    await ctx.db
      .update(emailLogs)
      .set({ status, providerId, error: failure ?? null })
      .where(eq(emailLogs.id, logId));
  } catch (err) {
    const logError = `Could not update email log: ${errorMessage(err)}`;
    return {
      kind,
      recipient,
      status: "failed",
      logId,
      providerId: providerId ?? undefined,
      error: failure ? `${failure}; ${logError}` : logError,
    };
  }

  return {
    kind,
    recipient,
    status,
    logId,
    ...(providerId ? { providerId } : {}),
    ...(failure ? { error: failure } : {}),
  };
}

async function runOrderEmails(
  db: Database,
  env: EmailEnv,
  orderId: string,
  options: SendOrderEmailOptions,
  isResend: boolean,
  kinds: readonly EmailKind[],
): Promise<OrderEmailsResult> {
  let orderNumber: string | null = null;
  try {
    const config = resolveEmailConfig(env);
    const now = options.now ?? Date.now();
    const siteUrl = (options.siteUrl ?? config.siteUrl).replace(/\/+$/, "");
    const loaded = await loadOrder(db, orderId, siteUrl);
    if (!loaded) {
      return {
        ok: false,
        orderId,
        orderNumber: null,
        attempts: [],
        error: "ORDER_NOT_FOUND",
      };
    }
    orderNumber = loaded.data.orderNumber;

    const sender: EmailSender | null =
      options.sender ?? (config.apiKey ? createResendSender(config.apiKey) : null);
    const senderConfigError = sender ? null : "RESEND_API_KEY is not configured";

    const ctx: AttemptContext = {
      db,
      orderId,
      config,
      sender,
      senderConfigError,
      isResend,
      now,
    };

    const attempts: EmailAttemptResult[] = [];
    const wantOwner = kinds.includes("order_owner");
    const wantCustomer = kinds.includes("order_customer");

    if (wantOwner) {
      const ownerRendered = renderOwnerOrderEmail(loaded.data);
      if (loaded.ownerRecipients.length === 0) {
        const reason = loaded.ownerRecipientsRaw.trim()
          ? "settings.notification_emails has no valid email addresses"
          : "Owner notification emails are not configured (settings.notification_emails)";
        attempts.push(await recordFailedLog(ctx, "order_owner", UNCONFIGURED_RECIPIENT, reason));
      } else {
        for (const recipient of loaded.ownerRecipients) {
          const message: EmailMessage = {
            from: config.from,
            to: recipient,
            ...(loaded.data.customerEmail
              ? { replyTo: loaded.data.customerEmail }
              : config.replyTo
                ? { replyTo: config.replyTo }
                : {}),
            subject: ownerRendered.subject,
            html: ownerRendered.html,
            text: ownerRendered.text,
          };
          attempts.push(await deliver(ctx, loaded.existingLogs, "order_owner", recipient, message));
        }
      }
    }

    if (wantCustomer) {
      const customerEmail = loaded.data.customerEmail;
      if (!customerEmail) {
        attempts.push({
          kind: "order_customer",
          recipient: "",
          status: "skipped",
          logId: null,
        });
      } else {
        const customerRendered = renderCustomerOrderEmail(loaded.data);
        const message: EmailMessage = {
          from: config.from,
          to: customerEmail,
          ...(config.replyTo ? { replyTo: config.replyTo } : {}),
          subject: customerRendered.subject,
          html: customerRendered.html,
          text: customerRendered.text,
        };
        attempts.push(
          await deliver(ctx, loaded.existingLogs, "order_customer", customerEmail, message),
        );
      }
    }

    return {
      ok: attempts.every((attempt) => attempt.status !== "failed"),
      orderId,
      orderNumber,
      attempts,
    };
  } catch {
    // Never throw into the checkout path, and never log customer data beyond the order id.
    console.error("order_email_unexpected_error", { orderId });
    return {
      ok: false,
      orderId,
      orderNumber,
      attempts: [],
      error: "UNEXPECTED_EMAIL_ERROR",
    };
  }
}

/**
 * Reads the order and sends the owner notification plus the customer confirmation (if the
 * order has an email), updating email_logs. Never throws: the order is already committed
 * before this is called, so every failure is recorded as a failed log row instead.
 *
 * Call after checkout (e.g. inside ctx.waitUntil), never inside the D1 batch.
 */
export async function sendOrderEmails(
  db: Database,
  env: EmailEnv,
  orderId: string,
  options: SendOrderEmailOptions = {},
): Promise<OrderEmailsResult> {
  return runOrderEmails(db, env, orderId, options, false, EMAIL_KINDS);
}

/**
 * Admin resend: sends fresh copies and records new email_logs attempts with new
 * idempotency keys (so Resend does not treat them as the original send).
 */
export async function resendOrderEmails(
  db: Database,
  env: EmailEnv,
  orderId: string,
  options: ResendOrderEmailOptions = {},
): Promise<OrderEmailsResult> {
  const requested = options.kinds?.length
    ? options.kinds.filter((kind): kind is EmailKind => EMAIL_KINDS.includes(kind))
    : EMAIL_KINDS;
  const kinds = requested.length > 0 ? Array.from(new Set(requested)) : EMAIL_KINDS;
  return runOrderEmails(db, env, orderId, options, true, kinds);
}
