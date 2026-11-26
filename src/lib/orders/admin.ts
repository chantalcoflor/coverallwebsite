import "server-only";

import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { computeTotals } from "@/lib/checkout/rules";
import { orderInclude, serializeOrder } from "@/lib/crm/serialize";
import { db } from "@/lib/db";
import { scheduleEmailQueueRun } from "@/lib/email/dispatch";
import { enqueueEmail } from "@/lib/email/queue";
import { orderStatusEmail, peso } from "@/lib/email/templates";
import { loadOrderForEmail } from "@/lib/orders/email-data";
import { onOrderPaid } from "@/lib/orders/events";
import {
  canTransition,
  CUSTOMER_NOTIFIED_STATUSES,
  STATUS_MESSAGES,
  type OrderStatusName,
} from "@/lib/orders/status";

export class ApiProblem extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
] as const;

export const orderPatchSchema = z
  .object({
    status: z.enum(STATUSES).optional(),
    /** PAID confirms a bank transfer / COD / pick-up payment; REFUNDED records a refund. */
    paymentStatus: z.enum(["PAID", "REFUNDED", "FAILED"]).optional(),
    deliveryFeeCentavos: z.number().int().min(0).max(10_000_000).optional(),
    adminNotes: z.string().max(5000).nullable().optional(),
    /** Shown on the timeline and in the customer email */
    note: z.string().trim().max(500).optional(),
    notifyCustomer: z.boolean().default(true),
  })
  .strict()
  .refine((v) => Object.keys(v).some((k) => k !== "notifyCustomer" && k !== "note"), {
    message: "Nothing to update.",
  });
export type OrderPatch = z.output<typeof orderPatchSchema>;

const stamp = (to: OrderStatusName, now: Date): Prisma.OrderUpdateInput => {
  if (to === "CONFIRMED") return { confirmedAt: now };
  if (to === "COMPLETED") return { completedAt: now };
  if (to === "CANCELLED") return { cancelledAt: now };
  return {};
};

export async function updateOrderFromApi(
  orderNumber: string,
  patch: OrderPatch,
  actorName: string,
) {
  const now = new Date();
  const effects = { paidNow: false, statusTo: null as OrderStatusName | null, feeSet: false };
  const note = patch.note ? `${patch.note} (via ${actorName})` : `Updated via ${actorName}`;

  await db.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { orderNumber } });
    if (!o) throw new ApiProblem(404, "not_found", `Order ${orderNumber} not found.`);
    const data: Prisma.OrderUpdateInput = {};
    const history: Prisma.OrderStatusHistoryCreateWithoutOrderInput[] = [];
    let status = o.status as OrderStatusName;

    if (patch.deliveryFeeCentavos !== undefined) {
      if (o.fulfillment !== "DELIVERY")
        throw new ApiProblem(422, "invalid", "Pick-up orders have no delivery fee.");
      if (o.paymentStatus === "PAID")
        throw new ApiProblem(422, "invalid", "Can't change the fee of a paid order.");
      const t = computeTotals(o.subtotalCentavos, patch.deliveryFeeCentavos, {
        mode: o.vatMode === "INCLUSIVE" ? "inclusive" : "exclusive",
        rateBps: o.vatRateBps,
      });
      Object.assign(data, {
        deliveryFeeCentavos: t.deliveryFeeCentavos,
        vatCentavos: t.vatCentavos,
        totalCentavos: t.totalCentavos,
      });
      history.push({
        fromStatus: status,
        toStatus: status,
        actorType: "CRM",
        note: `Delivery fee set to ${peso(patch.deliveryFeeCentavos)}. ${note}`,
      });
      effects.feeSet = true;
    }

    if (patch.paymentStatus === "PAID") {
      if (o.paymentStatus === "PAID")
        throw new ApiProblem(409, "conflict", "Order is already paid.");
      if (
        o.fulfillment === "DELIVERY" &&
        o.deliveryFeeCentavos === null &&
        patch.deliveryFeeCentavos === undefined
      ) {
        throw new ApiProblem(422, "invalid", "Set the delivery fee before confirming payment.");
      }
      Object.assign(data, { paymentStatus: "PAID", paidAt: now });
      if (status === "PENDING_PAYMENT") {
        history.push({
          fromStatus: status,
          toStatus: "PAID",
          actorType: "CRM",
          note: `Payment confirmed. ${note}`,
        });
        status = "PAID";
        data.status = "PAID";
      } else {
        history.push({
          fromStatus: status,
          toStatus: status,
          actorType: "CRM",
          note: `Payment confirmed. ${note}`,
        });
      }
      effects.paidNow = true;
    } else if (patch.paymentStatus) {
      data.paymentStatus = patch.paymentStatus;
      history.push({
        fromStatus: status,
        toStatus: status,
        actorType: "CRM",
        note: `Payment marked ${patch.paymentStatus}. ${note}`,
      });
    }

    if (patch.status && patch.status !== status) {
      const check = canTransition(status, patch.status, o.fulfillment);
      if (!check.ok) throw new ApiProblem(422, "invalid_transition", check.reason);
      history.push({ fromStatus: status, toStatus: patch.status, actorType: "CRM", note });
      Object.assign(data, { status: patch.status }, stamp(patch.status, now));
      effects.statusTo = patch.status;
    }

    if (patch.adminNotes !== undefined) data.adminNotes = patch.adminNotes;
    if (history.length) data.statusHistory = { create: history };
    await tx.order.update({ where: { id: o.id }, data });
  });

  const order = await db.order.findUniqueOrThrow({ where: { orderNumber }, include: orderInclude });

  // Side effects after commit (never undo the update if they fail)
  try {
    if (effects.paidNow) await onOrderPaid(order.id);
    if (
      patch.notifyCustomer &&
      (effects.feeSet ||
        (effects.statusTo && CUSTOMER_NOTIFIED_STATUSES.includes(effects.statusTo)))
    ) {
      const forEmail = await loadOrderForEmail(order.id);
      if (forEmail) {
        const msg = effects.statusTo
          ? STATUS_MESSAGES[effects.statusTo]
          : {
              title: "Delivery fee confirmed",
              body: `Your delivery fee is ${peso(order.deliveryFeeCentavos ?? 0)}. Your new order total is ${peso(order.totalCentavos)}.`,
            };
        await enqueueEmail({
          template: effects.statusTo
            ? `order.status.${effects.statusTo.toLowerCase()}`
            : "order.delivery_fee_set",
          to: forEmail.email,
          email: orderStatusEmail(forEmail, msg, patch.note ?? null),
          orderId: order.id,
        });
        scheduleEmailQueueRun();
      }
    }
  } catch (err) {
    console.error(`[api] side effects for ${orderNumber} failed`, err);
  }
  return serializeOrder(order);
}
