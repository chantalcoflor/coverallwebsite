/**
 * Checkout payload (validated in the browser step by step, and again on the server).
 * Prices are NOT part of the payload — the server prices every line from the database.
 */
import { z } from "zod";

import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "@/lib/cart/lines";
import { normalizePhMobile } from "@/lib/checkout/rules";

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const psgcCode = z.string().regex(/^\d{9}$/, "Choose from the list");

export const CUSTOMER_TYPES = {
  HOMEOWNER: "Homeowner / individual",
  CONTRACTOR: "Contractor",
  COMPANY: "Company / institution",
  DEALER: "Dealer / reseller",
} as const;

export const checkoutLineSchema = z.object({
  variantId: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
  colorName: z.string().trim().max(80).nullable(),
  customColorCode: z.string().trim().max(80).nullable(),
});

export const customerStepSchema = z.object({
  customerName: text(120).min(2, "Enter your full name"),
  company: optionalText(160),
  email: z.email("Enter a valid email address").max(200),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => normalizePhMobile(v) !== null,
      "Enter a Philippine mobile number, e.g. 0917 123 4567",
    ),
  customerType: z.enum(["HOMEOWNER", "CONTRACTOR", "COMPANY", "DEALER"], {
    error: "Choose one",
  }),
  tin: optionalText(30),
});

export const addressSchema = z.object({
  regionCode: psgcCode,
  provinceCode: z.union([psgcCode, z.literal("")]),
  cityCode: psgcCode,
  barangayCode: psgcCode,
  street: text(200).min(3, "Enter the house/lot number and street"),
  landmark: optionalText(200),
  postalCode: z
    .union([z.literal(""), z.string().regex(/^\d{4}$/, "4-digit ZIP code")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  siteContactName: optionalText(120),
  siteContactPhone: optionalText(30),
  preferredDate: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export const checkoutSchema = customerStepSchema
  .extend({
    fulfillment: z.enum(["DELIVERY", "PICKUP"]),
    address: addressSchema.optional(),
    paymentMethod: z.enum(["PAYMONGO", "GCASH", "BANK_TRANSFER", "COD", "PAY_ON_PICKUP"], {
      error: "Choose a payment method",
    }),
    customerNotes: optionalText(1000),
    agreeToTerms: z.literal(true, { error: "Please agree to the terms of sale" }),
    lines: z.array(checkoutLineSchema).min(1, "Your basket is empty").max(MAX_CART_LINES),
  })
  .superRefine((d, ctx) => {
    if (d.fulfillment === "DELIVERY" && !d.address) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "Enter your delivery address" });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; token: string; redirectUrl: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
      /** Basket lines the server rejected (price changed, unavailable, …) */
      lineErrors?: { variantId: string; message: string }[];
    };
