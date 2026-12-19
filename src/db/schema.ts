import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * D1 + Drizzle schema for KUKO ALMA (see KUKOALMA_AGENT_PLAN.md §8).
 *
 * Conventions:
 * - IDs: ULID text (generated in app code, see src/lib/ids.ts).
 * - Money: integer piasters (EGP x 100).
 * - Timestamps: integer Unix milliseconds, set in app code.
 * - Constraints (CHECK, FK, UNIQUE) live in the migration, not only in app code.
 */

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** Arabic text is optional everywhere; the store falls back to English. */
  nameAr: text("name_ar"),
  slug: text("slug").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    name: text("name").notNull(),
    nameAr: text("name_ar"),
    slug: text("slug").notNull().unique(),
    inspiredBy: text("inspired_by").notNull(),
    inspiredByAr: text("inspired_by_ar"),
    description: text("description").notNull().default(""),
    descriptionAr: text("description_ar"),
    notesTop: text("notes_top"),
    notesTopAr: text("notes_top_ar"),
    notesHeart: text("notes_heart"),
    notesHeartAr: text("notes_heart_ar"),
    notesBase: text("notes_base"),
    notesBaseAr: text("notes_base_ar"),
    seasonJson: text("season_json"),
    sizeMl: integer("size_ml"),
    price: integer("price").notNull(),
    salePrice: integer("sale_price"),
    stock: integer("stock").notNull().default(0),
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    check("products_stock_non_negative", sql`${t.stock} >= 0`),
    check("products_price_positive", sql`${t.price} > 0`),
    check(
      "products_sale_price_valid",
      sql`${t.salePrice} IS NULL OR (${t.salePrice} > 0 AND ${t.salePrice} < ${t.price})`,
    ),
    index("products_category_idx").on(t.categoryId),
    index("products_active_idx").on(t.isActive),
  ],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    r2KeyBase: text("r2_key_base").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [index("product_images_product_idx").on(t.productId, t.sortOrder)],
);

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    publicToken: text("public_token").notNull().unique(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    requestHash: text("request_hash").notNull(),
    status: text("status").notNull().default("pending"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email"),
    governorate: text("governorate").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    notes: text("notes"),
    internalNote: text("internal_note"),
    subtotal: integer("subtotal").notNull(),
    discountTotal: integer("discount_total").notNull().default(0),
    shippingFee: integer("shipping_fee").notNull().default(0),
    total: integer("total").notNull(),
    couponCode: text("coupon_code"),
    /** cod | vodafone_cash | instapay (validated by Zod; transfers are checked by the owner). */
    paymentMethod: text("payment_method").notNull().default("cod"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    check(
      "orders_status_valid",
      sql`${t.status} IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')`,
    ),
    check("orders_subtotal_non_negative", sql`${t.subtotal} >= 0`),
    check("orders_discount_non_negative", sql`${t.discountTotal} >= 0`),
    check("orders_shipping_non_negative", sql`${t.shippingFee} >= 0`),
    check("orders_total_non_negative", sql`${t.total} >= 0`),
    index("orders_status_idx").on(t.status),
    index("orders_created_idx").on(t.createdAt),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    productId: text("product_id").references(() => products.id),
    productNameSnapshot: text("product_name_snapshot").notNull(),
    unitPriceSnapshot: integer("unit_price_snapshot").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
    check("order_items_unit_price_positive", sql`${t.unitPriceSnapshot} > 0`),
    check("order_items_line_total_positive", sql`${t.lineTotal} > 0`),
    index("order_items_order_idx").on(t.orderId),
  ],
);

export const counters = sqliteTable("counters", {
  name: text("name").primaryKey(),
  value: integer("value").notNull(),
});

export const shippingZones = sqliteTable("shipping_zones", {
  id: text("id").primaryKey(),
  governorate: text("governorate").notNull().unique(),
  governorateAr: text("governorate_ar"),
  fee: integer("fee"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

export const coupons = sqliteTable(
  "coupons",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull().unique(),
    type: text("type").notNull(),
    value: integer("value").notNull(),
    freeShipping: integer("free_shipping", { mode: "boolean" }).notNull().default(false),
    minSubtotal: integer("min_subtotal").notNull().default(0),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    expiresAt: integer("expires_at"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    check("coupons_type_valid", sql`${t.type} IN ('percent', 'fixed')`),
    check("coupons_value_positive", sql`${t.value} > 0`),
    check("coupons_percent_max_100", sql`${t.type} <> 'percent' OR ${t.value} <= 100`),
    check("coupons_min_subtotal_non_negative", sql`${t.minSubtotal} >= 0`),
    check(
      "coupons_used_count_valid",
      sql`${t.usedCount} >= 0 AND (${t.maxUses} IS NULL OR ${t.usedCount} <= ${t.maxUses})`,
    ),
    check("coupons_max_uses_positive", sql`${t.maxUses} IS NULL OR ${t.maxUses} > 0`),
  ],
);

export const EMAIL_LOG_STATUSES = ["pending", "sent", "failed"] as const;

export const emailLogs = sqliteTable(
  "email_logs",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").references(() => orders.id),
    kind: text("kind").notNull(),
    recipient: text("recipient").notNull(),
    status: text("status").notNull().default("pending"),
    providerId: text("provider_id"),
    error: text("error"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    check("email_logs_status_valid", sql`${t.status} IN ('pending', 'sent', 'failed')`),
    index("email_logs_order_idx").on(t.orderId),
  ],
);

export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  consentedAt: integer("consented_at").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    adminEmail: text("admin_email").notNull(),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id").notNull(),
    detailsJson: text("details_json").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

/**
 * OpenNext D1 tag cache table (required by the `d1-next-tag-cache` override).
 * Column names and types mirror what @opennextjs/cloudflare queries/writes.
 */
export const revalidations = sqliteTable("revalidations", {
  tag: text("tag").primaryKey(),
  // Column name must stay camelCase: OpenNext's d1-next-tag-cache queries `revalidatedAt`.
  revalidatedAt: integer("revalidatedAt").notNull(),
  stale: integer("stale"),
  expire: integer("expire"),
});
