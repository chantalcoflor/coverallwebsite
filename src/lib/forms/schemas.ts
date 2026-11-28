/**
 * Zod schemas for the public inquiry forms. Shared by the client (react-hook-form)
 * and the server actions (authoritative validation).
 */
import { z } from "zod";

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Philippine landline or mobile, loosely: digits with optional +, spaces, dashes, parentheses. */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your phone number")
  .refine((v) => /^\+?[\d\s\-().]{7,20}$/.test(v) && v.replace(/\D/g, "").length >= 7, {
    message: "Enter a valid phone number, e.g. 0917 123 4567",
  });

export const contactFields = {
  name: text(120).min(2, "Enter your name"),
  company: optionalText(160),
  email: z.email("Enter a valid email address").max(200),
  phone: phoneSchema,
  /** RA 10173 consent — must be ticked */
  consent: z.literal(true, { error: "Please agree so we can contact you" }),
};

export const PROJECT_TYPES = [
  "Roof deck waterproofing",
  "Metal roof / gutter",
  "Wall cracks / leaks",
  "Epoxy / floor coating",
  "Water tank lining",
  "Steel structure / anti-corrosion",
  "High-temperature surfaces",
  "Painting (walls / building)",
  "Other",
] as const;

export const inspectionSchema = z.object({
  ...contactFields,
  projectAddress: text(300).min(5, "Enter the project address"),
  projectType: z.enum(PROJECT_TYPES, { error: "Choose the type of work" }),
  approxAreaSqm: z
    .union([z.literal(""), z.coerce.number().positive("Must be more than 0").max(1_000_000)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : v)),
  preferredDate: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a valid date"),
  message: optionalText(2000),
});
export type InspectionInput = z.input<typeof inspectionSchema>;

export const quoteItemSchema = z.object({
  productSlug: optionalText(120),
  productName: text(160).min(1, "Choose or type a product"),
  colorName: optionalText(80),
  quantity: z.coerce.number().int("Whole numbers only").min(1, "At least 1").max(100_000),
  note: optionalText(300),
});

export const quoteSchema = z.object({
  ...contactFields,
  items: z.array(quoteItemSchema).min(1, "Add at least one product").max(30),
  deliveryLocation: optionalText(200),
  message: optionalText(2000),
});
export type QuoteInput = z.input<typeof quoteSchema>;

/** "Become an Agent" applicants. Stored as a DEALER_APPLICATION lead (CRM contract unchanged). */
export const AGENT_TYPES = [
  "Freelance / sales agent",
  "Contractor / applicator",
  "Architect / engineer",
  "Property or building manager",
  "Hardware / paint store",
  "Other",
] as const;

export const dealerSchema = z.object({
  ...contactFields,
  /** Optional for individual agents; the applicant's own name is used when blank. */
  businessName: optionalText(160),
  businessType: z.enum(AGENT_TYPES, { error: "Choose what best describes you" }),
  businessAddress: text(300).min(3, "Enter the city or town you're based in"),
  tin: optionalText(30),
  yearsInBusiness: z
    .union([z.literal(""), z.coerce.number().int().min(0).max(200)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : v)),
  areasCovered: optionalText(300),
  estMonthlyVolume: optionalText(120),
  message: optionalText(2000),
});
export type DealerInput = z.input<typeof dealerSchema>;

/** "Message us": email OR phone is enough — at least one, so the team can reply. */
export const contactSchema = z
  .object({
    name: contactFields.name,
    company: contactFields.company,
    email: z
      .union([z.literal(""), z.email("Enter a valid email address").max(200)])
      .optional()
      .transform((v) => (v ? v : undefined)),
    phone: z
      .union([z.literal(""), phoneSchema])
      .optional()
      .transform((v) => (v ? v : undefined)),
    consent: contactFields.consent,
    subject: optionalText(160),
    message: text(4000).min(10, "Tell us a little more (at least 10 characters)"),
  })
  .refine((d) => Boolean(d.email || d.phone), {
    path: ["email"],
    message: "Leave your email or mobile number so we can reply",
  });
export type ContactInput = z.input<typeof contactSchema>;

export type FormResult =
  | { ok: true; reference: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
