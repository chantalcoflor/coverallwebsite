/**
 * API keys for /api/v1 (pure helpers; unit-tested). Keys look like `cppmi_<43 chars>`; only
 * a SHA-256 hash is stored, plus a short prefix to recognise the key in listings.
 */
import { createHash, randomBytes } from "node:crypto";

export const API_SCOPES = [
  "orders:read",
  "orders:write",
  "leads:read",
  "leads:write",
  "uploads:read",
  "catalog:read",
  "catalog:write",
  "settings:read",
  "settings:write",
  /** Outbox monitoring and retries (emails, CRM events) */
  "ops",
] as const;
export type ApiScope = (typeof API_SCOPES)[number];

export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function generateApiKey(): { key: string; prefix: string; hash: string } {
  const key = `cppmi_${randomBytes(32).toString("base64url")}`;
  return { key, prefix: key.slice(0, 12), hash: hashApiKey(key) };
}

export function looksLikeApiKey(value: string): boolean {
  return /^cppmi_[A-Za-z0-9_-]{43}$/.test(value);
}

export function hasScope(granted: string[], needed: ApiScope): boolean {
  return granted.includes(needed) || granted.includes("*");
}
