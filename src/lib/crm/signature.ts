/**
 * Outgoing webhook signature (pure; unit-tested; documented in docs/crm-integration.md).
 *
 * Header: `X-CPPMI-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>`
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export function signWebhook(secret: string, rawBody: string, timestamp: number): string {
  const v1 = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return `t=${timestamp},v1=${v1}`;
}

/** Reference verifier (what the receiving CRM should do). */
export function verifyWebhookSignature(opts: {
  header: string | null;
  rawBody: string;
  secret: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): boolean {
  if (!opts.header) return false;
  const parts = Object.fromEntries(
    opts.header.split(",").map((kv) => {
      const i = kv.indexOf("=");
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    }),
  );
  const t = Number(parts.t);
  if (!Number.isFinite(t) || !parts.v1) return false;
  const now = opts.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - t) > (opts.toleranceSeconds ?? 300)) return false;
  const expected = Buffer.from(
    signWebhook(opts.secret, opts.rawBody, t).split("v1=")[1] ?? "",
    "hex",
  );
  const given = Buffer.from(parts.v1, "hex");
  return (
    expected.length === given.length && expected.length > 0 && timingSafeEqual(expected, given)
  );
}
