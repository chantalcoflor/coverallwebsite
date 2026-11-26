import type { Metadata } from "next";

import { PageHeader } from "@/components/site/page-header";
import { isPaymongoConfigured } from "@/lib/env";
import { getDeliveryZones, getStoreSettings } from "@/lib/settings";

import { CheckoutFlow } from "./checkout-flow";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const [settings, zones] = await Promise.all([getStoreSettings(), getDeliveryZones()]);
  return (
    <>
      <PageHeader
        compact
        title="Checkout"
        crumbs={[{ href: "/basket", label: "Basket" }, { label: "Checkout" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CheckoutFlow
          config={{
            zones,
            vat: settings.vat,
            minimumOrderCentavos: settings.minimumOrderCentavos,
            pickup: settings.pickup,
            paymongoEnabled: isPaymongoConfigured(),
          }}
        />
      </div>
    </>
  );
}
