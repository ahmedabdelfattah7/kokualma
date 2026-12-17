import { z } from "zod";

export const newsletterSchema = z.object({
  email: z.email().max(254),
  consent: z.literal(true),
  turnstileToken: z.string().max(2048).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().min(5).max(254),
  message: z.string().trim().min(10).max(2000),
  turnstileToken: z.string().max(2048).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
