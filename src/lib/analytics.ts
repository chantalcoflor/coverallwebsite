/**
 * Consent + analytics helpers (browser). GA4 and the Meta Pixel load only after the visitor
 * accepts analytics cookies (Data Privacy Act / RA 10173). Calls are no-ops otherwise.
 */
export const CONSENT_KEY = "cppmi-consent-v1";
export const OPEN_CONSENT_EVENT = "cppmi:open-consent";
export const CONSENT_CHANGED_EVENT = "cppmi:consent-changed";

export type Consent = "accepted" | "declined";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function readConsent(): Consent | null {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "accepted" || v === "declined" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* private mode — the banner will simply ask again next visit */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: value }));
}

export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}

/** Ecommerce events in GA4 + Meta naming; silently skipped without consent. */
export function trackAddToCart(item: {
  id: string;
  name: string;
  priceCentavos: number;
  quantity: number;
}) {
  const value = (item.priceCentavos * item.quantity) / 100;
  window.gtag?.("event", "add_to_cart", {
    currency: "PHP",
    value,
    items: [
      {
        item_id: item.id,
        item_name: item.name,
        price: item.priceCentavos / 100,
        quantity: item.quantity,
      },
    ],
  });
  window.fbq?.("track", "AddToCart", {
    currency: "PHP",
    value,
    content_ids: [item.id],
    content_type: "product",
  });
}

export function trackPurchase(order: { orderNumber: string; totalCentavos: number }) {
  const value = order.totalCentavos / 100;
  window.gtag?.("event", "purchase", { transaction_id: order.orderNumber, currency: "PHP", value });
  window.fbq?.("track", "Purchase", { currency: "PHP", value });
}

export function trackLead(kind: string) {
  window.gtag?.("event", "generate_lead", { lead_type: kind });
  window.fbq?.("track", "Lead", { content_name: kind });
}
