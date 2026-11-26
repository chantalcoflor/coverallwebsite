import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { buildCheckoutLines } from "@/lib/orders/checkout-lines";
import { createCheckoutSession } from "@/lib/payments/paymongo";
import { onOrderPaid } from "@/lib/orders/events";

export class PaymentNotAllowedError extends Error {}

/** Creates a PayMongo Checkout Session for an unpaid online-payment order; returns its URL. */
export async function startOnlinePayment(orderId: string): Promise<string> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      publicToken: true,
      paymentMethod: true,
      paymentStatus: true,
      status: true,
      customerName: true,
      email: true,
      phone: true,
      totalCentavos: true,
      deliveryFeeCentavos: true,
      vatMode: true,
      vatCentavos: true,
      fulfillment: true,
      items: {
        orderBy: { id: "asc" },
        select: {
          productCode: true,
          productName: true,
          colorName: true,
          customColorCode: true,
          unit: true,
          quantity: true,
          unitPriceCentavos: true,
        },
      },
    },
  });
  if (!order) throw new PaymentNotAllowedError("Order not found.");
  if (order.paymentMethod !== "PAYMONGO")
    throw new PaymentNotAllowedError("This order is not paid online.");
  if (order.paymentStatus === "PAID")
    throw new PaymentNotAllowedError("This order is already paid.");
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    throw new PaymentNotAllowedError("This order was cancelled.");
  }
  if (order.fulfillment === "DELIVERY" && order.deliveryFeeCentavos === null) {
    throw new PaymentNotAllowedError(
      "We'll send a payment link once the delivery fee is confirmed.",
    );
  }

  const session = await createCheckoutSession({
    orderId: order.id,
    orderNumber: order.orderNumber,
    token: order.publicToken,
    lines: buildCheckoutLines(order),
    customer: { name: order.customerName, email: order.email, phone: order.phone },
  });
  await db.order.update({
    where: { id: order.id },
    data: { paymongoCheckoutSessionId: session.id },
  });
  return session.checkoutUrl;
}

// ── webhooks ────────────────────────────────────────────────────────────────

interface PaymongoPayment {
  id?: string;
  attributes?: {
    amount?: number;
    status?: string;
    source?: { type?: string };
    external_reference_number?: string | null;
  };
}

export interface PaymongoEvent {
  data?: {
    id?: string;
    attributes?: {
      type?: string;
      livemode?: boolean;
      data?: {
        id?: string;
        attributes?: {
          metadata?: Record<string, string> | null;
          payments?: PaymongoPayment[];
          payment_method_used?: string | null;
          reference_number?: string | null;
        };
      };
    };
  };
}

export type WebhookOutcome = "processed" | "duplicate" | "ignored" | "unmatched";

/**
 * Applies a verified PayMongo event exactly once: the WebhookEvent row (unique per event id)
 * and the order update commit together, so a failure lets PayMongo retry safely.
 */
export async function handlePaymongoEvent(event: PaymongoEvent): Promise<WebhookOutcome> {
  const eventId = event.data?.id;
  const type = event.data?.attributes?.type ?? "unknown";
  if (!eventId) return "ignored";

  const result: { paidOrderId: string | null } = { paidOrderId: null };
  try {
    const outcome = await db.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          provider: "paymongo",
          eventId,
          type,
          payload: event as unknown as Prisma.InputJsonValue,
          processedAt: new Date(),
        },
      });

      if (type !== "checkout_session.payment.paid") return "ignored" as const;

      const session = event.data?.attributes?.data;
      const orderId = session?.attributes?.metadata?.order_id;
      const order = await tx.order.findFirst({
        where: orderId ? { id: orderId } : { paymongoCheckoutSessionId: session?.id ?? "-" },
        select: { id: true, status: true, paymentStatus: true, totalCentavos: true },
      });
      if (!order) {
        await tx.webhookEvent.update({
          where: { provider_eventId: { provider: "paymongo", eventId } },
          data: { error: "No matching order" },
        });
        return "unmatched" as const;
      }
      if (order.paymentStatus === "PAID") return "processed" as const;

      const payments = (session?.attributes?.payments ?? []).filter(
        (p) => p.attributes?.status === "paid",
      );
      const paidAmount = payments.reduce((s, p) => s + (p.attributes?.amount ?? 0), 0);
      const payment = payments[0];
      const method =
        session?.attributes?.payment_method_used ?? payment?.attributes?.source?.type ?? null;

      if (paidAmount !== order.totalCentavos) {
        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "AWAITING_VERIFICATION",
            paymongoPaymentId: payment?.id ?? null,
            paymongoPaymentMethodUsed: method,
            statusHistory: {
              create: {
                toStatus: order.status,
                fromStatus: order.status,
                actorType: "PAYMONGO",
                note: `Paid ₱${(paidAmount / 100).toFixed(2)} but the order total is ₱${(order.totalCentavos / 100).toFixed(2)} — check before confirming.`,
              },
            },
          },
        });
        return "processed" as const;
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          status: order.status === "PENDING_PAYMENT" ? "PAID" : order.status,
          paidAt: new Date(),
          paymongoCheckoutSessionId: session?.id ?? undefined,
          paymongoPaymentId: payment?.id ?? null,
          paymongoPaymentMethodUsed: method,
          paymongoReference:
            payment?.attributes?.external_reference_number ??
            session?.attributes?.reference_number ??
            null,
          statusHistory: {
            create: {
              fromStatus: order.status,
              toStatus: order.status === "PENDING_PAYMENT" ? "PAID" : order.status,
              actorType: "PAYMONGO",
              note: `Paid online via ${method ?? "PayMongo"}`,
            },
          },
        },
      });
      result.paidOrderId = order.id;
      return "processed" as const;
    });
    if (result.paidOrderId) await onOrderPaid(result.paidOrderId);
    return outcome;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return "duplicate";
    }
    throw err;
  }
}
