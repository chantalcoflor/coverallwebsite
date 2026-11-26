/**
 * PayMongo webhook signature check (pure; unit-tested).
 *
 * Header: `Paymongo-Signature: t=<unix seconds>,te=<test sig>,li=<live sig>`
 * Signature = hex HMAC-SHA256(webhookSecret, `${t}.${rawBody}`). Test-mode events are signed
 * in `te`, live-mode events in `li`.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export interface SignatureParts {
  timestamp: number;
  test: string | null;
  live: string | null;
}

export function parseSignatureHeader(header: string | null): SignatureParts | null {
  if (!header) return null;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const i = kv.indexOf("=");
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    }),
  );
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return null;
  return { timestamp, test: parts.te || null, live: parts.li || null };
}

export function computeSignature(secret: string, timestamp: number, rawBody: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

/**
 * Verifies the signature for the expected mode. Rejects timestamps older than
 * `toleranceSeconds` (replay protection).
 */
export function verifyPaymongoSignature(opts: {
  header: string | null;
  rawBody: string;
  secret: string;
  livemode: boolean;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): boolean {
  const parts = parseSignatureHeader(opts.header);
  if (!parts) return false;
  const now = opts.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - parts.timestamp) > (opts.toleranceSeconds ?? 300)) return false;
  const given = opts.livemode ? parts.live : parts.test;
  if (!given) return false;
  return safeEqualHex(computeSignature(opts.secret, parts.timestamp, opts.rawBody), given);
}
