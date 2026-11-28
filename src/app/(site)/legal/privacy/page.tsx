import type { Metadata } from "next";

import { site } from "@/config/site";

import { LegalPage } from "../legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/legal/privacy" },
};

// TODO: client / counsel to review before go-live (Data Privacy Act of 2012, RA 10173).
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="November 26, 2026">
      <p>
        {site.legalName} (“CPPMI”, “we”) respects your privacy and processes personal data in line
        with the Data Privacy Act of 2012 (Republic Act No. 10173) and its implementing rules.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Contact details you give us: name, company, email, phone and address.</li>
        <li>Order details: products, quantities, delivery address and payment status.</li>
        <li>Inquiry details: project information and files you upload (photos, PDFs).</li>
        <li>
          Website usage data through analytics cookies, only if you accept them in the cookie
          banner.
        </li>
      </ul>
      <p>
        We never ask for your GCash PIN, bank password or card details. For GCash and bank transfers
        we keep only the payment screenshot or proof you upload, to confirm your payment.
      </p>
      <h2>Why we use it</h2>
      <ul>
        <li>To process, deliver and support your orders.</li>
        <li>To answer inquiries, schedule site inspections and prepare quotations.</li>
        <li>To meet legal, tax and accounting obligations.</li>
      </ul>
      <h2>Who we share it with</h2>
      <p>
        Only with service providers that help us run the business: banks and GCash (to confirm
        payments), couriers, email delivery, website hosting and our customer-management system. We
        do not sell personal data.
      </p>
      <h2>How long we keep it</h2>
      <p>
        Order records are kept as long as tax and accounting rules require. Inquiry data is kept
        while it is needed to serve you, then deleted or anonymised.
      </p>
      <h2>Your rights</h2>
      <p>
        You may ask to access, correct or delete your personal data, or object to its processing.
        Email{" "}
        <a href={`mailto:${site.contact.email}`} className="font-semibold text-teal-700 underline">
          {site.contact.email}
        </a>{" "}
        or call {site.contact.telephone.display}. You may also contact the National Privacy
        Commission.
      </p>
    </LegalPage>
  );
}
