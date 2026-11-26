"use client";

import { useEffect } from "react";

import { openConsentSettings, trackPurchase } from "@/lib/analytics";

/** Footer link that reopens the cookie banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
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
