import { describe, expect, it } from "vitest";

import { nextAttemptAfterFailure, RETRY_DELAYS_MS } from "@/lib/email/backoff";
import {
  esc,
  leadAcknowledgementEmail,
  leadCompanyEmail,
  newOrderCompanyEmail,
  orderConfirmationEmail,
  type OrderForEmail,
} from "@/lib/email/templates";

const order: OrderForEmail = {
  orderNumber: "CPPMI-20261127-0001",
  token: "tok_abcdefghijklmnopqrstuvwxyz",
  customerName: "Juan <script>alert(1)</script> dela Cruz",
  company: null,
  email: "juan@example.com",
  phone: "+639171234567",
  fulfillment: "DELIVERY",
  paymentMethod: "BANK_TRANSFER",
  addressLine: "Lot 1, Calubcob, Naic, Cavite",
  customerNotes: "Gate 2 <b>please</b>",
  subtotalCentavos: 75_000,
  deliveryFeeCentavos: 50_000,
  vatCentavos: 13_393,
  vatMode: "INCLUSIVE",
  totalCentavos: 125_000,
  items: [
    {
      productCode: "C-RP100",
      productName: "Roofing Paint",
      colorName: "White",
      customColorCode: null,
      unit: "gal",
      quantity: 1,
      unitPriceCentavos: 75_000,
      lineTotalCentavos: 75_000,
    },
  ],
};

const banks = [{ bank: "Test Bank", accountName: "CPPMI", accountNumber: "0000-1111-22" }];

describe("email templates", () => {
  it("escapes customer-supplied text", () => {
    expect(esc(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
    const { html } = newOrderCompanyEmail(order);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<b>please</b>");
  });

  it("confirmation shows totals, bank details and the order link", () => {
    const e = orderConfirmationEmail(order, banks);
    expect(e.subject).toBe("Order confirmed — your COVERALL order CPPMI-20261127-0001");
    expect(e.html).toContain("₱1,250.00");
    expect(e.html).toContain("0000-1111-22");
    expect(e.html).toContain("/order/tok_abcdefghijklmnopqrstuvwxyz");
    expect(e.text).toContain("CPPMI-20261127-0001");
  });

  it("flags quoted delivery fees for the team", () => {
    const e = newOrderCompanyEmail({ ...order, deliveryFeeCentavos: null });
    expect(e.html).toContain("confirm the delivery fee");
  });

  it("company email carries the full delivery details", () => {
    const { html } = newOrderCompanyEmail({
      ...order,
      customerType: "CONTRACTOR",
      tin: "123-456-789",
      landmark: "Beside the chapel",
      siteContactName: "Pedro",
      siteContactPhone: "0918 555 0202",
      preferredDate: "2026-12-01",
    });
    for (const s of [
      "Lot 1, Calubcob, Naic, Cavite",
      "Contractor",
      "TIN 123-456-789",
      "Beside the chapel",
      "Pedro · 0918 555 0202",
      "2026-12-01",
      "C-RP100",
    ])
      expect(html).toContain(s);
  });

  it("lead emails carry the reference and details", () => {
    const lead = {
      reference: "INS-20261127-0001",
      type: "SITE_INSPECTION" as const,
      name: "Maria Santos",
      company: "ACME",
      email: "maria@example.com",
      phone: "09171234567",
      message: "Roof leaks",
      details: [["Project address", "Naic, Cavite"]] as [string, string][],
      uploadCount: 2,
    };
    expect(leadCompanyEmail(lead).subject).toContain("INS-20261127-0001");
    expect(leadCompanyEmail(lead).html).toContain("2 file(s)");
    expect(leadAcknowledgementEmail(lead).html).toContain("free site inspection");
  });

  it("every website form gets its own, clear subject line", () => {
    const base = {
      name: "Maria Santos",
      company: null,
      email: "m@example.com",
      phone: "0917",
      uploadCount: 0,
    };
    const subj = (l: Parameters<typeof leadCompanyEmail>[0]) => leadCompanyEmail(l).subject;
    expect(
      subj({
        ...base,
        type: "SITE_INSPECTION",
        reference: "INS-1",
        message: null,
        details: [
          ["Project address", "Naic, Cavite"],
          ["Type of work", "Roof waterproofing"],
        ],
      }),
    ).toBe("[Inspection Request] INS-1 — Maria Santos · Roof waterproofing · Naic, Cavite");
    expect(
      subj({
        ...base,
        type: "QUOTATION",
        reference: "QUO-1",
        message: null,
        details: [["Products", "2 × Roofing Paint\n1 × Epoxy Primer"]],
      }),
    ).toBe("[Quotation Request] QUO-1 — Maria Santos · 2 × Roofing Paint +1 more");
    expect(
      subj({
        ...base,
        type: "DEALER_APPLICATION",
        reference: "AGT-1",
        message: null,
        details: [["Based in", "Naic, Cavite"]],
      }),
    ).toBe("[Agent Application] AGT-1 — Maria Santos · Naic, Cavite");
    expect(
      subj({
        ...base,
        type: "CONTACT",
        reference: "MSG-1",
        message: "Subject: Bulk order\n\nHello",
        details: [],
      }),
    ).toBe("[Website Inquiry] MSG-1 — Maria Santos · Bulk order");
    expect(newOrderCompanyEmail(order).subject).toMatch(
      /^\[Website Order\] CPPMI-20261127-0001 — .* · ₱1,250.00 · Bank-to-bank transfer/,
    );
    expect(
      leadAcknowledgementEmail({
        ...base,
        type: "DEALER_APPLICATION",
        reference: "AGT-1",
        message: null,
        details: [],
      }).subject,
    ).toBe("We received your agent application — COVERALL reference AGT-1");
  });
});

describe("retry backoff", () => {
  const now = new Date("2026-11-27T00:00:00Z");
  it("waits 1, 5 then 30 minutes and gives up after max attempts", () => {
    expect(nextAttemptAfterFailure(1, 3, now)?.getTime()).toBe(now.getTime() + RETRY_DELAYS_MS[0]);
    expect(nextAttemptAfterFailure(2, 3, now)?.getTime()).toBe(now.getTime() + RETRY_DELAYS_MS[1]);
    expect(nextAttemptAfterFailure(3, 3, now)).toBeNull();
    expect(nextAttemptAfterFailure(4, 5, now)?.getTime()).toBe(now.getTime() + RETRY_DELAYS_MS[2]);
  });
});
