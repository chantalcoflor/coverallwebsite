"use server";

import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { onPaymentProofUploaded } from "@/lib/orders/events";
import { PaymentNotAllowedError, startOnlinePayment } from "@/lib/orders/payments";
import { rateLimit } from "@/lib/security/request-guard";
import { storeUpload, validateUploads } from "@/lib/uploads";

const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;

export type OrderActionResult = { ok: true } | { ok: false; error: string };

/** "Pay now" on the order page: new PayMongo Checkout Session, then off to PayMongo. */
export async function payOnlineAction(token: string): Promise<OrderActionResult> {
  if (!TOKEN.test(token)) return { ok: false, error: "Order not found." };
  if (!(await rateLimit("pay-online", { limit: 10, windowSeconds: 600 }))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  }
  const order = await db.order.findUnique({ where: { publicToken: token }, select: { id: true } });
  if (!order) return { ok: false, error: "Order not found." };

  let url: string;
  try {
    url = await startOnlinePayment(order.id);
  } catch (err) {
    if (err instanceof PaymentNotAllowedError) return { ok: false, error: err.message };
    console.error("[pay-online] session failed", err);
    return { ok: false, error: "We couldn't start the payment. Please try again in a moment." };
  }
  redirect(url);
}

/** Bank transfer: customer uploads a proof of payment (image or PDF, ≤ 5 MB). */
export async function uploadProofAction(
  token: string,
  formData: FormData,
): Promise<OrderActionResult> {
  if (!TOKEN.test(token)) return { ok: false, error: "Order not found." };
  if (!(await rateLimit("payment-proof", { limit: 6, windowSeconds: 3600 }))) {
    return { ok: false, error: "Too many uploads. Please wait or email us the proof." };
  }
  const order = await db.order.findUnique({
    where: { publicToken: token },
    select: { id: true, orderNumber: true, status: true, paymentMethod: true, paymentStatus: true },
  });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.paymentMethod !== "BANK_TRANSFER" && order.paymentMethod !== "GCASH") {
    return { ok: false, error: "This order isn't paid by GCash or bank transfer." };
  }
  if (order.paymentStatus === "PAID") return { ok: false, error: "This order is already paid." };

  const file = formData.get("proof");
  const checked = await validateUploads(file instanceof File ? [file] : []);
  if (!checked.ok) return { ok: false, error: checked.error };
  const proof = checked.files[0];
  if (!proof) return { ok: false, error: "Choose a photo or PDF of your proof of payment." };

  try {
    const stored = await storeUpload(`orders/${order.orderNumber}`, proof);
    await db.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "AWAITING_VERIFICATION",
        uploads: {
          create: {
            kind: "PROOF_OF_PAYMENT",
            storageKey: stored.storageKey,
            url: stored.url,
            mimeType: proof.mime,
            sizeBytes: proof.bytes.byteLength,
            originalName: proof.name,
          },
        },
        statusHistory: {
          create: {
            fromStatus: order.status,
            toStatus: order.status,
            actorType: "CUSTOMER",
            note: "Proof of payment uploaded",
          },
        },
      },
    });
    await onPaymentProofUploaded(order.id);
    return { ok: true };
  } catch (err) {
    console.error("[payment-proof] upload failed", err);
    return { ok: false, error: "Upload failed. Please try again or email the proof to us." };
  }
}
