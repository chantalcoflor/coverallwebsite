import { timingSafeEqual } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { processCrmQueue } from "@/lib/crm/outbox";
import { env } from "@/lib/env";

/** GET /api/cron/crm — delivers due CRM webhook events (Vercel Cron, Bearer CRON_SECRET). */
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const secret = env().CRON_SECRET;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await processCrmQueue(50));
}
