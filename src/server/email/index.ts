export { resendOrderEmails, sendOrderEmails } from "./service";
export { createResendSender, RESEND_API_URL } from "./resend";
export {
  adminOrderUrl,
  DEFAULT_SITE_URL,
  DEFAULT_STORE_NAME,
  NOTIFICATION_EMAILS_SETTING,
  parseEmailRecipients,
  resolveEmailConfig,
  stagingBlockReason,
  STORE_NAME_SETTING,
  UNCONFIGURED_RECIPIENT,
} from "./config";
export {
  escapeHtml,
  formatOrderDate,
  renderCustomerOrderEmail,
  renderOwnerOrderEmail,
} from "./templates";
export type { OrderEmailData, OrderEmailItem, RenderedEmail } from "./templates";
export {
  EMAIL_KINDS,
  type EmailAttemptResult,
  type EmailAttemptStatus,
  type EmailEnv,
  type EmailKind,
  type EmailMessage,
  type EmailSendOptions,
  type EmailSendResult,
  type EmailSender,
  type OrderEmailsResult,
  type ResendOrderEmailOptions,
  type SendOrderEmailOptions,
} from "./types";
