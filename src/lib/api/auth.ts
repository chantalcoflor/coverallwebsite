import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/lib/db";

import { hashApiKey, hasScope, looksLikeApiKey, type ApiScope } from "./keys";

export interface ApiCaller {
  keyId: string;
  name: string;
  scopes: string[];
}

export function apiError(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json(
    { error: { code, message, ...(details ? { details } : {}) } },
    { status },
  );
}

/** Per-key fixed window (Postgres-backed, works across serverless instances). */
async function underLimit(keyId: string, limit = 600, windowSeconds = 60): Promise<boolean> {
  const key = `api:${keyId}`;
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
 * Authenticates `Authorization: Bearer cppmi_…` and checks the scope.
 * Returns the caller, or a ready-made error response.
 */
export async function requireApiKey(
  req: NextRequest,
  scope: ApiScope,
): Promise<{ ok: true; caller: ApiCaller } | { ok: false; response: NextResponse }> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!looksLikeApiKey(token)) {
    return { ok: false, response: apiError(401, "unauthorized", "Missing or malformed API key.") };
  }
  const key = await db.apiKey.findUnique({ where: { keyHash: hashApiKey(token) } });
  if (!key || key.revokedAt) {
    return { ok: false, response: apiError(401, "unauthorized", "Invalid or revoked API key.") };
  }
  if (!hasScope(key.scopes, scope)) {
    return {
      ok: false,
      response: apiError(403, "forbidden", `This key lacks the "${scope}" scope.`),
    };
  }
  if (!(await underLimit(key.id))) {
    return { ok: false, response: apiError(429, "rate_limited", "Too many requests. Slow down.") };
  }
  if (!key.lastUsedAt || Date.now() - key.lastUsedAt.getTime() > 5 * 60_000) {
    await db.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } });
  }
  return { ok: true, caller: { keyId: key.id, name: key.name, scopes: key.scopes } };
}

export async function readJson(req: NextRequest): Promise<unknown | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
