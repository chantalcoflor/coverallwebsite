import { describe, expect, it } from "vitest";

import { generateApiKey, hashApiKey, hasScope, looksLikeApiKey } from "@/lib/api/keys";
import { signWebhook, verifyWebhookSignature } from "@/lib/crm/signature";
import { canTransition } from "@/lib/orders/status";

describe("X-CPPMI-Signature", () => {
  const body = JSON.stringify({
    id: "evt",
    event: "order.created",
    data: { order: { orderNumber: "CPPMI-1" } },
  });
  const t = 1_800_000_000;

  it("round-trips sign → verify", () => {
    const header = signWebhook("s3cret", body, t);
    expect(header).toMatch(/^t=1800000000,v1=[0-9a-f]{64}$/);
    expect(verifyWebhookSignature({ header, rawBody: body, secret: "s3cret", nowSeconds: t })).toBe(
      true,
    );
  });

  it("rejects tampering, the wrong secret and old timestamps", () => {
    const header = signWebhook("s3cret", body, t);
    expect(
      verifyWebhookSignature({ header, rawBody: `${body} `, secret: "s3cret", nowSeconds: t }),
    ).toBe(false);
    expect(verifyWebhookSignature({ header, rawBody: body, secret: "other", nowSeconds: t })).toBe(
      false,
    );
    expect(
      verifyWebhookSignature({ header, rawBody: body, secret: "s3cret", nowSeconds: t + 600 }),
    ).toBe(false);
    expect(verifyWebhookSignature({ header: null, rawBody: body, secret: "s3cret" })).toBe(false);
  });
});

describe("API keys", () => {
  it("generates unique, well-formed keys and stores only a hash", () => {
    const a = generateApiKey();
    const b = generateApiKey();
    expect(looksLikeApiKey(a.key)).toBe(true);
    expect(a.key).not.toBe(b.key);
    expect(a.hash).toBe(hashApiKey(a.key));
    expect(a.hash).not.toContain(a.key.slice(6));
    expect(a.prefix).toBe(a.key.slice(0, 12));
  });

  it("rejects malformed keys", () => {
    expect(looksLikeApiKey("cppmi_short")).toBe(false);
    expect(looksLikeApiKey(`sk_${"a".repeat(43)}`)).toBe(false);
  });

  it("checks scopes, with * granting everything", () => {
    expect(hasScope(["orders:read"], "orders:read")).toBe(true);
    expect(hasScope(["orders:read"], "orders:write")).toBe(false);
    expect(hasScope(["*"], "uploads:read")).toBe(true);
  });
});

describe("order status transitions", () => {
  it("allows the normal delivery and pick-up paths", () => {
    expect(canTransition("PENDING_PAYMENT", "CONFIRMED", "DELIVERY").ok).toBe(true);
    expect(canTransition("CONFIRMED", "OUT_FOR_DELIVERY", "DELIVERY").ok).toBe(true);
    expect(canTransition("OUT_FOR_DELIVERY", "COMPLETED", "DELIVERY").ok).toBe(true);
    expect(canTransition("PAID", "READY_FOR_PICKUP", "PICKUP").ok).toBe(true);
    expect(canTransition("READY_FOR_PICKUP", "COMPLETED", "PICKUP").ok).toBe(true);
  });

  it("blocks impossible or wrong-fulfilment changes", () => {
    expect(canTransition("CONFIRMED", "OUT_FOR_DELIVERY", "PICKUP").ok).toBe(false);
    expect(canTransition("CONFIRMED", "READY_FOR_PICKUP", "DELIVERY").ok).toBe(false);
    expect(canTransition("CANCELLED", "CONFIRMED", "DELIVERY").ok).toBe(false);
    expect(canTransition("COMPLETED", "PROCESSING", "DELIVERY").ok).toBe(false);
    expect(canTransition("PAID", "PAID", "DELIVERY").ok).toBe(false);
  });
});
