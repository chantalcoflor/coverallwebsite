import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { renderOrderPdf } from "@/lib/pdf/order-pdf";

import { nextAttemptAfterFailure } from "./backoff";
import { getEmailProvider, type EmailAttachment } from "./provider";
import type { RenderedEmail } from "./templates";

/**
 * Email outbox. Emails are stored first (EmailLog, PENDING) and sent by processEmailQueue —
 * right after the request via after(), and again by the cron route for retries.
 * Each row is claimed atomically (PENDING → SENDING) so it is never sent twice.
 * Attachments are stored as specs and regenerated at send time.
 */
export type AttachmentSpec = { kind: "order-pdf"; orderId: string };

export async function enqueueEmail(input: {
  template: string;
  to: string;
  cc?: string | null;
  replyTo?: string | null;
  email: RenderedEmail;
  attachments?: AttachmentSpec[];
  orderId?: string;
  leadId?: string;
}): Promise<void> {
  await db.emailLog.create({
    data: {
      template: input.template,
      to: input.to,
      cc: input.cc ?? null,
      replyTo: input.replyTo ?? null,
      subject: input.email.subject,
      html: input.email.html,
      text: input.email.text,
      attachments: (input.attachments ?? []) as unknown as Prisma.InputJsonValue,
      orderId: input.orderId ?? null,
      leadId: input.leadId ?? null,
    },
  });
}

async function resolveAttachments(specs: unknown): Promise<EmailAttachment[]> {
  const list = Array.isArray(specs) ? (specs as AttachmentSpec[]) : [];
  const out: EmailAttachment[] = [];
  for (const spec of list) {
    if (spec?.kind === "order-pdf" && spec.orderId) {
      const pdf = await renderOrderPdf(spec.orderId);
      if (pdf)
        out.push({ filename: pdf.filename, content: pdf.content, contentType: "application/pdf" });
    }
  }
  return out;
}

export interface QueueRunResult {
  sent: number;
  failed: number;
  retrying: number;
  skipped: string | null;
}

export async function processEmailQueue(limit = 20): Promise<QueueRunResult> {
  const provider = getEmailProvider();
  if (!provider) {
    return {
      sent: 0,
      failed: 0,
      retrying: 0,
      skipped: "Email is not configured (SMTP or Resend).",
    };
  }

  // Recover rows stuck in SENDING (e.g. the function was killed mid-send).
  await db.emailLog.updateMany({
    where: { status: "SENDING", updatedAt: { lt: new Date(Date.now() - 10 * 60_000) } },
    data: { status: "PENDING" },
  });

  const due = await db.emailLog.findMany({
    where: { status: "PENDING", nextAttemptAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true },
  });

  const result: QueueRunResult = { sent: 0, failed: 0, retrying: 0, skipped: null };
  for (const { id } of due) {
    const claimed = await db.emailLog.updateMany({
      where: { id, status: "PENDING" },
      data: { status: "SENDING", attempts: { increment: 1 } },
    });
    if (claimed.count !== 1) continue; // another worker got it

    const row = await db.emailLog.findUniqueOrThrow({ where: { id } });
    try {
      const attachments = await resolveAttachments(row.attachments);
      const { messageId } = await provider.send({
        to: row.to,
        cc: row.cc,
        replyTo: row.replyTo,
        subject: row.subject,
        html: row.html,
        text: row.text,
        attachments,
      });
      await db.emailLog.update({
        where: { id },
        data: { status: "SENT", sentAt: new Date(), providerMessageId: messageId, lastError: null },
      });
      result.sent++;
    } catch (err) {
      const next = nextAttemptAfterFailure(row.attempts, row.maxAttempts);
      await db.emailLog.update({
        where: { id },
        data: {
          status: next ? "PENDING" : "FAILED",
          nextAttemptAt: next ?? row.nextAttemptAt,
          lastError: err instanceof Error ? err.message.slice(0, 2000) : String(err),
        },
      });
      if (next) result.retrying++;
      else result.failed++;
      console.error(`[email] ${row.template} → ${row.to} failed (attempt ${row.attempts})`, err);
    }
  }
  return result;
}
