import type { Metadata } from "next";
import Link from "next/link";

import { site } from "@/config/site";

import { LegalPage } from "../legal-page";

export const metadata: Metadata = {
  title: "Terms of Sale",
  alternates: { canonical: "/legal/terms" },
};

// TODO: client / counsel to review before go-live.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Sale" updated="November 26, 2026">
      <p>
        These terms apply to orders placed on this website with {site.legalName} (“CPPMI”). By
        placing an order you agree to them.
      </p>
      <h2>Prices</h2>
      <ul>
        <li>Prices are in Philippine pesos and include 12% VAT.</li>
        <li>
          Prices are confirmed when you place your order. If a price is shown in error, we will
          contact you before processing the order.
        </li>
        <li>Delivery fees are shown at checkout, or confirmed after ordering for some areas.</li>
      </ul>
      <h2>Colors</h2>
      <p>
        On-screen colors are approximate. Custom colors are confirmed by our team before production.
        Tinted (custom-color) products are made to order.
      </p>
      <h2>Order confirmation</h2>
      <p>
        You receive an order number and email after checkout. Orders paid by GCash or bank transfer
        are processed once payment is verified. We may cancel an order and refund any payment if a
        product cannot be supplied.
      </p>
      <h2>Product use</h2>
      <p>
        Follow the product label and technical data sheet for surface preparation, application and
        safety. Results depend on surface condition and application.
      </p>
      <h2>Delivery and returns</h2>
      <p>
        See our{" "}
        <Link href="/legal/delivery-returns" className="font-semibold text-teal-700 underline">
          Delivery &amp; Returns
        </Link>{" "}
        policy.
      </p>
      <h2>Contact</h2>
      <p>
        {site.address.full} · {site.contact.telephone.display} · {site.contact.email}
      </p>
    </LegalPage>
  );
}
