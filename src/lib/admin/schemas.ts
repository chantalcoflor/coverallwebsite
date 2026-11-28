/**
 * Validation for back-office updates made through /api/v1 (pure; unit-tested).
 */
import { z } from "zod";

const centavos = z.number().int().min(0).max(100_000_000);

export const SETTING_SCHEMAS = {
  bankAccounts: z
    .array(
      z.object({
        bank: z.string().trim().min(2).max(80),
        accountName: z.string().trim().min(2).max(120),
        accountNumber: z.string().trim().min(4).max(40),
        branch: z.string().trim().max(80).optional(),
      }),
    )
    .min(1)
    .max(5),
  gcashAccounts: z
    .array(
      z.object({
        accountName: z.string().trim().min(2).max(120),
        number: z.string().trim().min(10).max(20),
      }),
    )
    .min(1)
    .max(3),
  minimumOrderCentavos: centavos,
  pickup: z.object({
    enabled: z.boolean(),
    label: z.string().trim().min(3).max(120),
    address: z.string().trim().min(10).max(300),
    payOnPickupAllowed: z.boolean(),
  }),
  announcement: z.object({
    enabled: z.boolean(),
    text: z.string().trim().min(3).max(140),
    href: z
      .string()
      .trim()
      .max(200)
      .refine(
        (v) => v.startsWith("/") || /^https:\/\//.test(v),
        "Use a site path (/…) or an https:// link",
      ),
  }),
  vat: z.object({
    mode: z.enum(["inclusive", "exclusive"]),
    rateBps: z.number().int().min(0).max(5000),
  }),
} as const;

export type SettingKey = keyof typeof SETTING_SCHEMAS;
export const SETTING_KEYS = Object.keys(SETTING_SCHEMAS) as SettingKey[];

export function isSettingKey(key: string): key is SettingKey {
  return key in SETTING_SCHEMAS;
}

export const zonePatchSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    /** null = "quoted after the order" */
    feeCentavos: centavos.nullable().optional(),
    codAllowed: z.boolean().optional(),
    isActive: z.boolean().optional(),
    regionCodes: z
      .array(z.string().regex(/^\d{10}$/))
      .max(30)
      .optional(),
    provinceCodes: z
      .array(z.string().regex(/^\d{10}$/))
      .max(120)
      .optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update." });

export const productPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    shortDescription: z.string().trim().max(400).nullable().optional(),
    description: z.string().trim().max(8000).nullable().optional(),
    isActive: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    isQuoteOnly: z.boolean().optional(),
    coverageSqmPerUnit: z.number().positive().max(1000).nullable().optional(),
    sdsUrl: z.string().url().max(500).nullable().optional(),
    metaTitle: z.string().trim().max(70).nullable().optional(),
    metaDescription: z.string().trim().max(160).nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update." });

export const variantPatchSchema = z
  .object({
    /** null = Request a Quote */
    priceCentavos: centavos.nullable().optional(),
    dealerPriceCentavos: centavos.nullable().optional(),
    isAvailable: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update." });

export const variantBulkSchema = z
  .array(z.object({ sku: z.string().min(3).max(60) }).and(variantPatchSchema))
  .min(1)
  .max(500)
  .refine((rows) => new Set(rows.map((r) => r.sku)).size === rows.length, {
    message: "Each sku may appear only once.",
  });

export const colorUpsertSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use a hex color like #1F4656"),
    /** Own price for this color in centavos; null → the Custom Color variant price */
    priceCentavos: z.number().int().min(0).max(100_000_000).nullable().optional(),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(1000).optional(),
  })
  .strict();
