import "server-only";

import { createHash } from "node:crypto";

import { headers } from "next/headers";

import { db } from "@/lib/db";
import { env } from "@/lib/env";

/** Client IP from proxy headers (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
}

/** Hash the IP so the RateLimit table never stores raw addresses. */
function ipKey(ip: string): string {
  return createHash("sha256").update(`cppmi-rate-limit:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Fixed-window rate limit backed by Postgres (works across serverless instances).
 * Returns true when the request is allowed.
 */
export async function rateLimit(
  bucket: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
): Promise<boolean> {
  const key = `${bucket}:${ipKey(await clientIp())}`;
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now()
                       THEN now() + make_interval(secs => ${windowSeconds})
                       ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 0) <= limit;
}

/**
 * Cloudflare Turnstile check. Skipped (allowed) when TURNSTILE_SECRET_KEY is not set,
 * so local dev and previews work without keys.
 */
export async function verifyTurnstile(token: string | null): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: await clientIp() }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
