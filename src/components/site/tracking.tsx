"use client";

import { useEffect } from "react";

import { openConsentSettings, trackPurchase } from "@/lib/analytics";

/**
 * Footer link that reopens the cookie banner. Hidden when no analytics IDs are configured —
 * then there is no banner (nothing to consent to) and the button would do nothing.
 */
export function CookieSettingsButton({ className }: { className?: string }) {
  if (!process.env.NEXT_PUBLIC_GA4_ID && !process.env.NEXT_PUBLIC_META_PIXEL_ID) return null;
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      Cookie settings
    </button>
  );
}

/** Fires the purchase event once per order (the order page can be revisited). */
export function PurchaseTracker({
  orderNumber,
  totalCentavos,
}: {
  orderNumber: string;
  totalCentavos: number;
}) {
  useEffect(() => {
    const key = `cppmi-tracked-${orderNumber}`;
    try {
      if (window.sessionStorage.getItem(key) || window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, "1");
    } catch {
      return;
    }
    // Give consented trackers a moment to load on first paint.
    const t = setTimeout(() => trackPurchase({ orderNumber, totalCentavos }), 1500);
    return () => clearTimeout(t);
  }, [orderNumber, totalCentavos]);
  return null;
}
