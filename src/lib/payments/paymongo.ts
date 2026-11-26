import "server-only";

import { site } from "@/config/site";
import { env, isPaymongoLiveMode } from "@/lib/env";

/**
 * Minimal PayMongo REST client (Checkout Sessions).
 * Docs: https://developers.paymongo.com/reference/create-a-checkout
 */
const API = "https://api.paymongo.com/v1";

/** Methods offered on the PayMongo-hosted page. PayMongo hides any not enabled on the account. */
export const PAYMONGO_METHODS = [
  "gcash",
  "paymaya",
  "qrph",
  "card",
  "grab_pay",
  "shopee_pay",
  "dob",
  "dob_ubp",
  "brankas_bdo",
  "brankas_landbank",
  "brankas_metrobank",
] as const;

function authHeader(): string {
  const key = env().PAYMONGO_SECRET_KEY;
  if (!key) throw new Error("PayMongo is not configured (PAYMONGO_SECRET_KEY).");
  return `Basic ${Buffer.from(`${key}:`).toString("base64")}`;
}

export class PaymongoError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      Accept: "application/json",
      ...init.headers,
    },
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const detail = (body as { errors?: { detail?: string }[] } | null)?.errors?.[0]?.detail;
    throw new PaymongoError(detail ?? `PayMongo ${path} failed (${res.status})`, res.status, body);
  }
  return body as T;
}

export interface CheckoutLine {
  name: string;
  /** centavos per unit */
  amount: number;
  quantity: number;
  description?: string;
}

export interface CreatedSession {
  id: string;
  checkoutUrl: string;
}

export async function createCheckoutSession(input: {
  orderId: string;
  orderNumber: string;
  token: string;
  lines: CheckoutLine[];
  customer: { name: string; email: string; phone: string };
}): Promise<CreatedSession> {
  const res = await call<{ data: { id: string; attributes: { checkout_url: string } } }>(
    "/checkout_sessions",
    {
      method: "POST",
      body: JSON.stringify({
        data: {
          attributes: {
            line_items: input.lines.map((l) => ({
              name: l.name.slice(0, 255),
              description: l.description?.slice(0, 255),
              amount: l.amount,
              quantity: l.quantity,
              currency: "PHP",
            })),
            payment_method_types: PAYMONGO_METHODS,
            description: `${site.legalName} order ${input.orderNumber}`,
            reference_number: input.orderNumber,
            billing: {
              name: input.customer.name,
              email: input.customer.email,
              phone: input.customer.phone,
            },
            send_email_receipt: true,
            show_description: true,
            show_line_items: true,
            success_url: `${site.url}/order/${input.token}?paid=1`,
            cancel_url: `${site.url}/order/${input.token}`,
            metadata: { order_id: input.orderId, order_number: input.orderNumber },
          },
        },
      }),
    },
  );
  return { id: res.data.id, checkoutUrl: res.data.attributes.checkout_url };
}

export const paymongoMode = (): "live" | "test" => (isPaymongoLiveMode() ? "live" : "test");
