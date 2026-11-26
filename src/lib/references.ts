import "server-only";

import { db } from "@/lib/db";

/** "20260901" in Philippine time. */
export function manilaDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return parts.replaceAll("-", "");
}

export function formatReference(prefix: string, dateKey: string, seq: number): string {
  return `${prefix}-${dateKey}-${String(seq).padStart(4, "0")}`;
}

/**
 * Next human-friendly reference, e.g. "INS-20260901-0003" or "CPPMI-20260901-0012".
 * The daily counter is incremented atomically (INSERT … ON CONFLICT), so concurrent
 * requests never share a number.
 */
export async function nextReference(prefix: string, now: Date = new Date()): Promise<string> {
  const dateKey = manilaDateKey(now);
  const key = `${prefix.toLowerCase()}:${dateKey}`;
  const rows = await db.$queryRaw<{ value: number }[]>`
    INSERT INTO "DailyCounter" ("key", "value") VALUES (${key}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "DailyCounter"."value" + 1
    RETURNING "value"`;
  const seq = rows[0]?.value;
  if (!seq) throw new Error("Could not allocate a reference number");
  return formatReference(prefix, dateKey, seq);
}
