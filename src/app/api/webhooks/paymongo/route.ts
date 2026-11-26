import { NextResponse, type NextRequest } from "next/server";

import { env, isPaymongoLiveMode } from "@/lib/env";
import { handlePaymongoEvent, type PaymongoEvent } from "@/lib/orders/payments";
import { verifyPaymongoSignature } from "@/lib/payments/paymongo-signature";

/**
 * POST /api/webhooks/paymongo
 * Register this URL in the PayMongo dashboard (or via the API) for the event
 * `checkout_session.payment.paid`. The signature is checked against PAYMONGO_WEBHOOK_SECRET
 * before anything in the body is trusted; each event is applied at most once.
 */
export async function POST(req: NextRequest) {
  const secret = env().PAYMONGO_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBody = await req.text();
  const livemode = isPaymongoLiveMode();
  const valid = verifyPaymongoSignature({
    header: req.headers.get("paymongo-signature"),
    rawBody,
    secret,
    livemode,
  });
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: PaymongoEvent;
  try {
    event = JSON.parse(rawBody) as PaymongoEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  // A test-mode event must never settle an order on a live site (and vice versa).
  if (event.data?.attributes?.livemode !== livemode) {
    return NextResponse.json({ received: true, outcome: "ignored" });
  }

  try {
    const outcome = await handlePaymongoEvent(event);
    return NextResponse.json({ received: true, outcome });
  } catch (err) {
    console.error("[paymongo-webhook] processing failed", err);
    // 5xx → PayMongo retries; nothing was committed for this event.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
