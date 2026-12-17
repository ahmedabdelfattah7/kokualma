import { formatEGP } from "@/lib/money";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/payment";

export interface OrderEmailItem {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderEmailData {
  orderId: string;
  orderNumber: string;
  status: string;
  createdAt: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  governorate: string;
  city: string;
  address: string;
  notes: string | null;
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  paymentMethod: PaymentMethod;
  /** Number or address the customer sends a transfer to; null for cash or if unset. */
  paymentDestination: string | null;
  items: OrderEmailItem[];
  storeName: string;
  siteUrl: string;
  adminOrderUrl: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes every dynamic value placed into HTML email templates. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

function escapeMultiline(value: string): string {
  return escapeHtml(value.replace(/\r\n?/g, "\n")).replace(/\n/g, "<br>");
}

/** Display timestamp in Africa/Cairo (the store's timezone). */
export function formatOrderDate(timestampMs: number): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(timestampMs));
  } catch {
    return new Date(timestampMs).toISOString();
  }
}

function formatShipping(piasters: number): string {
  return piasters === 0 ? "Free" : formatEGP(piasters);
}

function wrapHtml(storeName: string, title: string, bodyHtml: string): string {
  return [
    "<!doctype html>",
    '<html lang="en" dir="ltr">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>${escapeHtml(title)}</title>`,
    "</head>",
    '<body style="margin:0;padding:24px 12px;background:#FAF7F1;color:#211913;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;">',
    '<div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E8E0D3;border-radius:8px;padding:28px;">',
    `<p style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:20px;letter-spacing:0.16em;color:#211913;">${escapeHtml(storeName)}</p>`,
    bodyHtml,
    '<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #E8E0D3;color:#6F6457;font-size:13px;">',
    `${escapeHtml(storeName)} — luxury extrait de parfum.`,
    "</p>",
    "</div>",
    "</body>",
    "</html>",
  ].join("\n");
}

function renderItemsHtml(items: readonly OrderEmailItem[]): string {
  const rows = items
    .map(
      (item) =>
        `<tr>
<td style="padding:8px 0;border-bottom:1px solid #E8E0D3;">${escapeHtml(item.name)}</td>
<td style="padding:8px 0;border-bottom:1px solid #E8E0D3;text-align:center;">${item.quantity}</td>
<td style="padding:8px 0;border-bottom:1px solid #E8E0D3;text-align:right;white-space:nowrap;">${escapeHtml(formatEGP(item.unitPrice))}</td>
<td style="padding:8px 0;border-bottom:1px solid #E8E0D3;text-align:right;white-space:nowrap;">${escapeHtml(formatEGP(item.lineTotal))}</td>
</tr>`,
    )
    .join("\n");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:16px 0;">
<thead>
<tr>
<th style="text-align:left;padding:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6F6457;">Item</th>
<th style="text-align:center;padding:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6F6457;">Qty</th>
<th style="text-align:right;padding:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6F6457;">Unit</th>
<th style="text-align:right;padding:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6F6457;">Line total</th>
</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>`;
}

function renderTotalsRowsHtml(data: OrderEmailData): string {
  const rows = [
    `<tr><td style="padding:2px 0;color:#6F6457;">Subtotal</td><td style="padding:2px 0;text-align:right;">${escapeHtml(formatEGP(data.subtotal))}</td></tr>`,
  ];
  if (data.discountTotal > 0) {
    const coupon = data.couponCode ? ` (${escapeHtml(data.couponCode)})` : "";
    rows.push(
      `<tr><td style="padding:2px 0;color:#6F6457;">Discount${coupon}</td><td style="padding:2px 0;text-align:right;">−${escapeHtml(formatEGP(data.discountTotal))}</td></tr>`,
    );
  }
  rows.push(
    `<tr><td style="padding:2px 0;color:#6F6457;">Shipping</td><td style="padding:2px 0;text-align:right;">${escapeHtml(formatShipping(data.shippingFee))}</td></tr>`,
    `<tr><td style="padding:8px 0 0;border-top:1px solid #E8E0D3;font-weight:bold;">Total</td><td style="padding:8px 0 0;border-top:1px solid #E8E0D3;text-align:right;font-weight:bold;">${escapeHtml(formatEGP(data.total))}</td></tr>`,
  );
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 20px;max-width:320px;margin-left:auto;">
<tbody>
${rows.join("\n")}
</tbody>
</table>`;
}

function renderTotalsText(data: OrderEmailData): string[] {
  const lines = [`Subtotal: ${formatEGP(data.subtotal)}`];
  if (data.discountTotal > 0) {
    const coupon = data.couponCode ? ` (${data.couponCode})` : "";
    lines.push(`Discount${coupon}: -${formatEGP(data.discountTotal)}`);
  }
  lines.push(`Shipping: ${formatShipping(data.shippingFee)}`);
  lines.push(`Total: ${formatEGP(data.total)}`);
  return lines;
}

function renderItemsText(items: readonly OrderEmailItem[]): string[] {
  return items.map(
    (item) =>
      `- ${item.name} x ${item.quantity} @ ${formatEGP(item.unitPrice)} = ${formatEGP(item.lineTotal)}`,
  );
}

const paymentName = (method: PaymentMethod) =>
  method === "cod" ? "Cash on delivery (COD)" : PAYMENT_LABELS[method];

function customerPaymentNote(data: OrderEmailData): string {
  if (data.paymentMethod === "cod") {
    return "Please have the order total ready in cash when your order arrives.";
  }
  const to = data.paymentDestination ? ` to ${data.paymentDestination}` : "";
  return `Send ${formatEGP(data.total)}${to} and mention ${data.orderNumber}. We confirm your order once the money arrives.`;
}

/** Owner notification: order number, items, total, customer contact/address and admin link. */
export function renderOwnerOrderEmail(data: OrderEmailData): RenderedEmail {
  const subject = `New order ${data.orderNumber} — ${data.storeName}`;
  const customerLines = [
    `Name: ${data.customerName}`,
    `Phone: ${data.customerPhone}`,
    ...(data.customerEmail ? [`Email: ${data.customerEmail}`] : []),
    `Governorate: ${data.governorate}`,
    `City: ${data.city}`,
    `Address: ${data.address}`,
    ...(data.notes ? [`Notes: ${data.notes}`] : []),
  ];

  const text = [
    `New order ${data.orderNumber}`,
    `Placed: ${formatOrderDate(data.createdAt)} (Africa/Cairo)`,
    `Status: ${data.status}`,
    "",
    "Items:",
    ...renderItemsText(data.items),
    "",
    ...renderTotalsText(data),
    "",
    `Payment: ${paymentName(data.paymentMethod)}`,
    ...(data.paymentMethod === "cod"
      ? []
      : ["Check that the money arrived before confirming this order."]),
    "",
    "Customer:",
    ...customerLines,
    "",
    `Admin: ${data.adminOrderUrl}`,
  ].join("\n");

  const customerHtml = [
    `<p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(data.customerName)}</p>`,
    `<p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(data.customerPhone)}</p>`,
    ...(data.customerEmail
      ? [`<p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(data.customerEmail)}</p>`]
      : []),
    `<p style="margin:0 0 6px;"><strong>Governorate:</strong> ${escapeHtml(data.governorate)}</p>`,
    `<p style="margin:0 0 6px;"><strong>City:</strong> ${escapeHtml(data.city)}</p>`,
    `<p style="margin:0 0 6px;"><strong>Address:</strong> ${escapeMultiline(data.address)}</p>`,
    ...(data.notes
      ? [`<p style="margin:0 0 6px;"><strong>Notes:</strong> ${escapeMultiline(data.notes)}</p>`]
      : []),
  ].join("\n");

  const bodyHtml = [
    `<p style="margin:0 0 4px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#7D5F34;">New order</p>`,
    `<h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:normal;">Order ${escapeHtml(data.orderNumber)}</h1>`,
    `<p style="margin:0 0 4px;color:#6F6457;">Placed: ${escapeHtml(formatOrderDate(data.createdAt))} (Africa/Cairo)</p>`,
    `<p style="margin:0 0 16px;color:#6F6457;">Status: ${escapeHtml(data.status)}</p>`,
    `<h2 style="margin:0;font-size:15px;letter-spacing:0.04em;">Items</h2>`,
    renderItemsHtml(data.items),
    renderTotalsRowsHtml(data),
    `<p style="margin:0 0 16px;"><strong>Payment:</strong> ${escapeHtml(paymentName(data.paymentMethod))}${data.paymentMethod === "cod" ? "" : ". Check that the money arrived before confirming this order."}</p>`,
    `<h2 style="margin:0 0 8px;font-size:15px;letter-spacing:0.04em;">Customer</h2>`,
    customerHtml,
    `<p style="margin:20px 0 0;"><a href="${escapeHtml(data.adminOrderUrl)}" style="display:inline-block;padding:10px 18px;background:#211913;color:#FAF7F1;text-decoration:none;border-radius:999px;">Open order in admin</a></p>`,
    `<p style="margin:8px 0 0;color:#6F6457;font-size:13px;word-break:break-all;">${escapeHtml(data.adminOrderUrl)}</p>`,
  ].join("\n");

  return { subject, html: wrapHtml(data.storeName, subject, bodyHtml), text };
}

/** Customer confirmation: summary, totals and how to pay. */
export function renderCustomerOrderEmail(data: OrderEmailData): RenderedEmail {
  const subject = `Your ${data.storeName} order ${data.orderNumber}`;
  const text = [
    `Thank you for your order, ${data.customerName}.`,
    "",
    `Order number: ${data.orderNumber}`,
    `Placed: ${formatOrderDate(data.createdAt)} (Africa/Cairo)`,
    "",
    "Items:",
    ...renderItemsText(data.items),
    "",
    ...renderTotalsText(data),
    "",
    "Delivery:",
    `Name: ${data.customerName}`,
    `Phone: ${data.customerPhone}`,
    `Governorate: ${data.governorate}`,
    `City: ${data.city}`,
    `Address: ${data.address}`,
    ...(data.notes ? [`Notes: ${data.notes}`] : []),
    "",
    `Payment: ${paymentName(data.paymentMethod)}. ${customerPaymentNote(data)}`,
    "",
    `If you have any questions, reply to this email or contact ${data.storeName}.`,
  ].join("\n");

  const bodyHtml = [
    `<p style="margin:0 0 4px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#7D5F34;">Order received</p>`,
    `<h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:normal;">Thank you for your order</h1>`,
    `<p style="margin:0 0 16px;color:#6F6457;">Order number: <strong style="color:#211913;">${escapeHtml(data.orderNumber)}</strong><br>Placed: ${escapeHtml(formatOrderDate(data.createdAt))} (Africa/Cairo)</p>`,
    `<h2 style="margin:0;font-size:15px;letter-spacing:0.04em;">Order summary</h2>`,
    renderItemsHtml(data.items),
    renderTotalsRowsHtml(data),
    `<h2 style="margin:0 0 8px;font-size:15px;letter-spacing:0.04em;">Delivery</h2>`,
    `<p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(data.customerName)}</p>`,
    `<p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(data.customerPhone)}</p>`,
    `<p style="margin:0 0 6px;"><strong>Governorate:</strong> ${escapeHtml(data.governorate)}</p>`,
    `<p style="margin:0 0 6px;"><strong>City:</strong> ${escapeHtml(data.city)}</p>`,
    `<p style="margin:0 0 16px;"><strong>Address:</strong> ${escapeMultiline(data.address)}</p>`,
    `<div style="padding:14px 16px;background:#FAF7F1;border:1px solid #E8E0D3;border-radius:6px;">`,
    `<p style="margin:0;"><strong>Payment: ${escapeHtml(paymentName(data.paymentMethod))}.</strong> ${escapeHtml(customerPaymentNote(data))}</p>`,
    `</div>`,
    `<p style="margin:16px 0 0;color:#6F6457;">If you have any questions, reply to this email or contact ${escapeHtml(data.storeName)}.</p>`,
  ].join("\n");

  return { subject, html: wrapHtml(data.storeName, subject, bodyHtml), text };
}
