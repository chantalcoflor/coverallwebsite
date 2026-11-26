import "server-only";

import { z } from "zod";

/**
 * Server-side environment, validated once on first access. Optional integrations
 * (PayMongo, SMTP, CRM, Turnstile) may be blank in local dev; features that need
 * them check `isConfigured` helpers and degrade gracefully instead of crashing.
 */
const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  AUTH_SECRET: z.string().min(16, "AUTH_SECRET is required (npx auth secret)"),
  AUTH_GOOGLE_ID: optional,
  AUTH_GOOGLE_SECRET: optional,

  PAYMONGO_SECRET_KEY: optional,
  PAYMONGO_PUBLIC_KEY: optional,
  PAYMONGO_WEBHOOK_SECRET: optional,

  EMAIL_PROVIDER: z.enum(["smtp", "resend"]).default("smtp"),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  EMAIL_FROM: z.string().default("CPPMI <coverall.incorporated@gmail.com>"),
  EMAIL_COMPANY_RECIPIENTS: z.string().default("coverall.incorporated@gmail.com"),
  RESEND_API_KEY: optional,

  CRM_PROVIDER: z
    .enum(["generic", "zoho", "hubspot", "gohighlevel", "bitrix24"])
    .default("generic"),
  CRM_WEBHOOK_URL: optional,
  CRM_WEBHOOK_SECRET: optional,

  CRON_SECRET: optional,
  BLOB_READ_WRITE_TOKEN: optional,
  TURNSTILE_SECRET_KEY: optional,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export const isPaymongoConfigured = (): boolean =>
  Boolean(env().PAYMONGO_SECRET_KEY && env().PAYMONGO_WEBHOOK_SECRET);

export const isPaymongoLiveMode = (): boolean =>
  env().PAYMONGO_SECRET_KEY?.startsWith("sk_live_") ?? false;

export const isEmailConfigured = (): boolean =>
  env().EMAIL_PROVIDER === "resend"
    ? Boolean(env().RESEND_API_KEY)
    : Boolean(env().SMTP_USER && env().SMTP_PASSWORD);

export const isCrmConfigured = (): boolean =>
  Boolean(env().CRM_WEBHOOK_URL && env().CRM_WEBHOOK_SECRET);
