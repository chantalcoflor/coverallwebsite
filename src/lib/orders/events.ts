import "server-only";

import { enqueueCrmEvent, scheduleCrmQueueRun, type CrmEventName } from "@/lib/crm/outbox";
import { loadOrderJson } from "@/lib/crm/serialize";
import { scheduleEmailQueueRun } from "@/lib/email/dispatch";
import { companyRecipients } from "@/lib/email/provider";
import { enqueueEmail } from "@/lib/email/queue";
import {
  newOrderCompanyEmail,
  orderConfirmationEmail,
  paymentReceivedEmail,
  proofUploadedCompanyEmail,
} from "@/lib/email/templates";
import { loadOrderForEmail } from "@/lib/orders/email-data";
import { getStoreSettings } from "@/lib/settings";

/**
 * Order lifecycle hooks: queue notifications (and, from Stage 7, CRM events). A failure here
 * is logged and never breaks the checkout or webhook that triggered it.
 */
async function crm(event: CrmEventName, orderId: string): Promise<void> {
  await safely(`crm ${event}`, async () => {
    const data = await loadOrderJson(orderId);
    if (!data) return;
    await enqueueCrmEvent(event, { order: data });
    scheduleCrmQueueRun();
  });
}

async function safely(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    console.error(`[order-events] ${name} failed`, err);
  }
}

export async function onOrderCreated(orderId: string): Promise<void> {
  await safely("onOrderCreated", async () => {
    const order = await loadOrderForEmail(orderId);
    if (!order) return;
    const { bankAccounts, gcashAccounts } = await getStoreSettings();
    const pdf = [{ kind: "order-pdf" as const, orderId }];
    await enqueueEmail({
      template: "order.confirmed.customer",
      to: order.email,
      email: orderConfirmationEmail(order, bankAccounts, gcashAccounts),
      attachments: pdf,
      orderId,
    });
    await enqueueEmail({
      template: "order.confirmed.company",
      to: companyRecipients(),
      replyTo: order.email,
      email: newOrderCompanyEmail(order),
      attachments: pdf,
      orderId,
    });
    scheduleEmailQueueRun();
  });
  await crm("order.created", orderId);
}

export async function onOrderPaid(orderId: string): Promise<void> {
  await safely("onOrderPaid", async () => {
    const order = await loadOrderForEmail(orderId);
    if (!order) return;
    await enqueueEmail({
      template: "order.paid.customer",
      to: order.email,
      email: paymentReceivedEmail(order, "customer"),
      attachments: [{ kind: "order-pdf", orderId }],
      orderId,
    });
    await enqueueEmail({
      template: "order.paid.company",
      to: companyRecipients(),
      replyTo: order.email,
      email: paymentReceivedEmail(order, "company"),
      orderId,
    });
    scheduleEmailQueueRun();
  });
  await crm("order.paid", orderId);
}

export async function onPaymentProofUploaded(orderId: string): Promise<void> {
  await safely("onPaymentProofUploaded", async () => {
    const order = await loadOrderForEmail(orderId);
    if (!order) return;
    await enqueueEmail({
      template: "order.proof_uploaded.company",
      to: companyRecipients(),
      replyTo: order.email,
      email: proofUploadedCompanyEmail(order),
      orderId,
    });
    scheduleEmailQueueRun();
  });
  await crm("order.payment_proof_uploaded", orderId);
}
