import "server-only";

import { after } from "next/server";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { nextAttemptAfterFailure } from "@/lib/email/backoff";
import { env, isCrmConfigured } from "@/lib/env";

import { API_VERSION } from "./serialize";
import { signWebhook } from "./signature";

/**
 * CRM outbox. Events are stored (CrmEvent, PENDING) with a snapshot of the order/lead, then
 * delivered by a CrmAdapter right after the request and retried by /api/cron/crm.
 */
export type CrmEventName =
  | "order.created"
  | "order.paid"
  | "order.payment_proof_uploaded"
  | "lead.inspection_requested"
  | "lead.quote_requested"
  | "lead.dealer_applied"
  | "lead.contact_received";

export interface CrmAdapter {
  readonly name: string;
  deliver(input: { deliveryId: string; event: string; body: string }): Promise<{ status: number }>;
}

/** Generic signed JSON webhook (works with any CRM, Zapier, Make, n8n or a custom app). */
export class GenericWebhookAdapter implements CrmAdapter {
  readonly name = "generic";
  constructor(
    private readonly url: string,
    private readonly secret: string,
  ) {}

  async deliver({ deliveryId, event, body }: { deliveryId: string; event: string; body: string }) {
    const res = await fetch(this.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "CPPMI-Webhooks/1",
        "X-CPPMI-Event": event,
        "X-CPPMI-Delivery": deliveryId,
        "X-CPPMI-Signature": signWebhook(this.secret, body, Math.floor(Date.now() / 1000)),
      },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    await res.arrayBuffer().catch(() => undefined);
    return { status: res.status };
  }
}

/**
 * Adapter for CRM_PROVIDER. Dedicated adapters (Zoho, HubSpot, …) can be added here later;
 * until then every provider receives the generic signed webhook.
 */
export function getCrmAdapter(): CrmAdapter | null {
  if (!isCrmConfigured()) return null;
  const e = env();
  return new GenericWebhookAdapter(e.CRM_WEBHOOK_URL as string, e.CRM_WEBHOOK_SECRET as string);
}

export async function enqueueCrmEvent(event: CrmEventName, data: unknown): Promise<void> {
  if (!isCrmConfigured()) return; // nothing to deliver to — the /api/v1 API still has everything
  await db.crmEvent.create({
    data: {
      event,
      provider: env().CRM_PROVIDER,
      payload: {
        event,
        apiVersion: API_VERSION,
        occurredAt: new Date().toISOString(),
        data,
      } as Prisma.InputJsonValue,
    },
  });
}

export function scheduleCrmQueueRun(): void {
  const run = () =>
    processCrmQueue().catch((err: unknown) => console.error("[crm] queue run failed", err));
  try {
    after(run);
  } catch {
    void run();
  }
}

export interface CrmRunResult {
  delivered: number;
  retrying: number;
  failed: number;
  skipped: string | null;
}

export async function processCrmQueue(limit = 25): Promise<CrmRunResult> {
  const adapter = getCrmAdapter();
  if (!adapter)
    return { delivered: 0, retrying: 0, failed: 0, skipped: "CRM webhook is not configured." };

  // Rows claimed more than 10 minutes ago and never finished (crash) go back to PENDING.
  await db.crmEvent.updateMany({
    where: { status: "SENDING", nextAttemptAt: { lt: new Date(Date.now() - 10 * 60_000) } },
    data: { status: "PENDING" },
  });

  const due = await db.crmEvent.findMany({
    where: { status: "PENDING", nextAttemptAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true },
  });

  const result: CrmRunResult = { delivered: 0, retrying: 0, failed: 0, skipped: null };
  for (const { id } of due) {
    const claimed = await db.crmEvent.updateMany({
      where: { id, status: "PENDING" },
      data: { status: "SENDING", attempts: { increment: 1 }, nextAttemptAt: new Date() },
    });
    if (claimed.count !== 1) continue;
    const row = await db.crmEvent.findUniqueOrThrow({ where: { id } });
    const body = JSON.stringify({ id: row.id, ...(row.payload as Record<string, unknown>) });

    let status = 0;
    let error: string | null = null;
    try {
      ({ status } = await adapter.deliver({ deliveryId: row.id, event: row.event, body }));
      if (status < 200 || status >= 300) error = `HTTP ${status}`;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }

    if (!error) {
      await db.crmEvent.update({
        where: { id },
        data: { status: "SENT", deliveredAt: new Date(), responseCode: status, lastError: null },
      });
      result.delivered++;
      continue;
    }
    const next = nextAttemptAfterFailure(row.attempts, row.maxAttempts);
    await db.crmEvent.update({
      where: { id },
      data: {
        status: next ? "PENDING" : "FAILED",
        nextAttemptAt: next ?? new Date(),
        responseCode: status || null,
        lastError: error.slice(0, 2000),
      },
    });
    if (next) result.retrying++;
    else result.failed++;
  }
  return result;
}
