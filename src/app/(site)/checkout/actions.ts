"use server";

import { checkoutSchema, type PlaceOrderResult } from "@/lib/checkout/schema";
import { placeOrder } from "@/lib/orders/place-order";
import { rateLimit, verifyTurnstile } from "@/lib/security/request-guard";

/**
 * Places an order. FormData: "payload" (JSON checkout data), honeypot "website",
 * Turnstile "cf-turnstile-response". Every price is recalculated on the server.
 */
export async function placeOrderAction(formData: FormData): Promise<PlaceOrderResult> {
  if (String(formData.get("website") ?? "") !== "") {
    return { ok: false, error: "Could not place the order." };
  }
  if (!(await rateLimit("checkout", { limit: 10, windowSeconds: 600 }))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes or call us." };
  }
  const token = formData.get("cf-turnstile-response");
  if (!(await verifyTurnstile(typeof token === "string" ? token : null))) {
    return { ok: false, error: "Please complete the security check and try again." };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { ok: false, error: "Invalid order data." };
  }
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }

  try {
    return await placeOrder(parsed.data);
  } catch (err) {
    console.error("[checkout] placeOrder failed", err);
    return { ok: false, error: "We couldn't place your order. Please try again or call us." };
  }
}
