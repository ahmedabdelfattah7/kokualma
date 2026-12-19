import { z } from "zod";
import { PAYMENT_METHODS } from "@/lib/payment";

export const MAX_DISTINCT_LINES = 20;
export const MAX_QTY_PER_PRODUCT = 10;

export const checkoutItemSchema = z.object({
  productId: z.string().trim().min(1).max(64),
  quantity: z.number().int().min(1).max(100),
});

export const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(24),
  email: z
    .union([z.literal(""), z.email().max(254)])
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  governorate: z.string().trim().min(2).max(80),
  city: z.string().trim().min(1).max(120),
  address: z.string().trim().min(5).max(500),
  notes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
});

export const checkoutRequestSchema = z.object({
  idempotencyKey: z.string().trim().min(16).max(128),
  expectedTotal: z.number().int().min(0).max(100_000_000),
  items: z.array(checkoutItemSchema).min(1).max(MAX_DISTINCT_LINES),
  customer: checkoutCustomerSchema,
  couponCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v.toUpperCase() : undefined)),
  paymentMethod: z.enum(PAYMENT_METHODS).default("cod"),
  turnstileToken: z.string().max(2048).optional(),
});

export const cartQuoteRequestSchema = z.object({
  items: z.array(checkoutItemSchema).min(1).max(MAX_DISTINCT_LINES),
  governorate: z.string().trim().max(80).optional(),
  /** Language for product names and messages in the reply. */
  locale: z.enum(["en", "ar"]).optional(),
  couponCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v.toUpperCase() : undefined)),
});

export type CartQuoteRequest = z.infer<typeof cartQuoteRequestSchema>;
export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;
export type CheckoutItemInput = z.infer<typeof checkoutItemSchema>;

export interface MergedItem {
  productId: string;
  quantity: number;
}

export type MergeResult =
  | { ok: true; items: MergedItem[] }
  | { ok: false; code: "TOO_MANY_LINES" | "QTY_LIMIT"; message: string };

/**
 * Merges duplicate product lines before any other processing (KUKOALMA_AGENT_PLAN.md §9),
 * then enforces max 20 distinct lines and max 10 units per product.
 * Output is sorted by productId so request hashes are deterministic.
 */
export function mergeCheckoutItems(items: readonly CheckoutItemInput[]): MergeResult {
  const totals = new Map<string, number>();
  for (const item of items) {
    totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.quantity);
  }
  if (totals.size > MAX_DISTINCT_LINES) {
    return {
      ok: false,
      code: "TOO_MANY_LINES",
      message: `An order can contain at most ${MAX_DISTINCT_LINES} different products.`,
    };
  }
  for (const quantity of totals.values()) {
    if (quantity > MAX_QTY_PER_PRODUCT) {
      return {
        ok: false,
        code: "QTY_LIMIT",
        message: `An order can contain at most ${MAX_QTY_PER_PRODUCT} units of the same product.`,
      };
    }
  }
  const merged = Array.from(totals.entries())
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0));
  return { ok: true, items: merged };
}
