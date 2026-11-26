import "server-only";

import type { NextResponse } from "next/server";

import { ApiProblem } from "@/lib/orders/admin";

import { apiError } from "./auth";

/** Converts thrown ApiProblems into JSON errors; anything else becomes a logged 500. */
export async function handleApi(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiProblem) return apiError(err.status, err.code, err.message);
    console.error("[api/v1] unexpected error", err);
    return apiError(500, "server_error", "Something went wrong.");
  }
}

/** Shared list params: ?limit=1..100&cursor=<id>&updatedSince=<ISO date> */
export function listParams(q: URLSearchParams) {
  const limit = Math.min(100, Math.max(1, Number(q.get("limit")) || 50));
  const cursor = q.get("cursor") || undefined;
  const since = q.get("updatedSince");
  const updatedSince = since && !Number.isNaN(Date.parse(since)) ? new Date(since) : undefined;
  if (since && !updatedSince)
    throw new ApiProblem(400, "bad_request", "updatedSince must be an ISO date.");
  return { limit, cursor, updatedSince };
}

export function csvEnum<T extends string>(
  value: string | null,
  allowed: readonly T[],
  name: string,
): T[] | undefined {
  if (!value) return undefined;
  const list = value.split(",").map((s) => s.trim().toUpperCase());
  const bad = list.filter((v) => !allowed.includes(v as T));
  if (bad.length) throw new ApiProblem(400, "bad_request", `Unknown ${name}: ${bad.join(", ")}`);
  return list as T[];
}
