import type { Metadata } from "next";

import { site } from "@/config/site";
import { storeConfig } from "@/config/store";
import { formatPHPCompact } from "@/lib/money";

import { LegalPage } from "../legal-page";

export const metadata: Metadata = {
  title: "Delivery & Returns",
  alternates: { canonical: "/legal/delivery-returns" },
};

// TODO: client to confirm fees, lead times and the returns policy before go-live.
export default function DeliveryReturnsPage() {
  return (
    <LegalPage title="Delivery & Returns" updated="November 26, 2026">
      <h2>Delivery fees</h2>
      <ul>
        {storeConfig.deliveryZones.map((z) => (
          <li key={z.code}>
            <strong>{z.name}:</strong>{" "}
            {z.feeCentavos === null
              ? "confirmed by our team after you order"
              : formatPHPCompact(z.feeCentavos)}
            {z.codAllowed && " · cash on delivery available"}
          </li>
        ))}
      </ul>
      <h2>Free pick-up</h2>
      <p>
        Pick up your order for free at our plant: {storeConfig.pickup.address}. We will email you
        when it is ready.
      </p>
      <h2>Returns</h2>
      <ul>
        <li>
          Tell us within 7 days of receipt if a product arrives damaged, leaking or is not what you
          ordered. We will replace it or refund you.
        </li>
        <li>
          Custom-color (tinted) products are made to order and cannot be returned unless they are
          defective.
        </li>
        <li>Opened or used products can only be returned if they are defective.</li>
      </ul>
      <p>
        To request a return, call {site.contact.telephone.display} or email {site.contact.email}{" "}
        with your order number and photos.
      </p>
    </LegalPage>
  );
}
