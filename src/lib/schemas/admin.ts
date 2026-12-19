/** Admin form input. Forms send strings; these schemas convert and bound them. */
import { z } from "zod";
import { egpToPiasters } from "@/lib/money";
import { ORDER_STATUSES } from "@/db/schema";

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1);
const optionalText = (max: number) => text(max).transform((v) => v || null);
/** Arabic text: empty clears it (the store then shows English); left out keeps it. */
const arabic = (max: number) =>
  text(max)
    .optional()
    .transform((v) => (v === undefined ? undefined : v || null));
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

const amount = z
  .string()
  .trim()
  .regex(/^\d{1,7}(\.\d{1,2})?$/)
  .transform((v) => egpToPiasters(Number(v)));
const optionalAmount = z.union([z.literal("").transform(() => null), amount]);
const count = z
  .string()
  .trim()
  .regex(/^\d{1,6}$/)
  .transform(Number);
const optionalCount = z.union([z.literal("").transform(() => null), count]);
const slug = z
  .string()
  .trim()
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const statusSchema = z.object({
  from: z.enum(ORDER_STATUSES),
  to: z.enum(ORDER_STATUSES),
});
export const noteSchema = z.object({ internalNote: optionalText(1000) });
export const areaFeesSchema = z.object({
  cairo: optionalAmount,
  delta: optionalAmount,
  upper: optionalAmount,
});
export const zoneSchema = z.object({ fee: optionalAmount, isActive: checkbox });

export const couponSchema = z
  .object({
    code: required(40).transform((v) => v.toUpperCase()),
    type: z.enum(["percent", "fixed"]),
    value: z
      .string()
      .trim()
      .regex(/^\d{1,6}$/)
      .transform(Number),
    freeShipping: checkbox,
    minSubtotal: optionalAmount.transform((v) => v ?? 0),
    maxUses: optionalCount,
    expiresOn: z.union([z.literal(""), z.iso.date()]),
  })
  .refine((v) => v.value > 0 && (v.type === "fixed" || v.value <= 100), { path: ["value"] });

export const settingsSchema = z.object({
  store_name: required(80),
  notification_emails: text(500),
  free_shipping_threshold: optionalAmount,
  payment_vodafone_cash_number: text(30),
  payment_instapay_address: text(120),
  whatsapp_number: text(30),
});

export const categorySchema = z.object({
  name: required(60),
  nameAr: arabic(60),
  slug,
  sortOrder: count,
  isActive: checkbox,
});

const percent = z.union([z.literal("").transform(() => null), count.pipe(z.number().max(100))]);

export const productSchema = z
  .object({
    name: required(80),
    nameAr: arabic(80),
    slug,
    categoryId: required(64),
    inspiredBy: text(120),
    inspiredByAr: arabic(120),
    description: text(4000),
    descriptionAr: arabic(4000),
    notesTop: optionalText(300),
    notesHeart: optionalText(300),
    notesBase: optionalText(300),
    notesTopAr: arabic(300),
    notesHeartAr: arabic(300),
    notesBaseAr: arabic(300),
    sizeMl: optionalCount,
    price: amount.pipe(z.number().positive()),
    salePrice: optionalAmount,
    stock: count,
    isFeatured: checkbox,
    isActive: checkbox,
    sortOrder: count,
    spring: percent,
    summer: percent,
    autumn: percent,
    winter: percent,
    /** Version check: the row's updated_at when the form was opened. */
    updatedAt: optionalCount.or(z.coerce.number().int().min(0)).optional(),
  })
  .refine((v) => v.salePrice === null || (v.salePrice > 0 && v.salePrice < v.price), {
    path: ["salePrice"],
  });
