/**
 * Email templates (pure functions → subject/html/text). Table-based, inline-styled HTML that
 * renders in Gmail, Outlook and phone mail apps. Every customer-supplied value is escaped.
 */
import { site } from "@/config/site";
import { CUSTOMER_TYPES } from "@/lib/checkout/schema";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "₱1,250.00" — emails can use the peso sign (unlike the PDF's built-in font). */
export function peso(centavos: number): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    centavos / 100,
  );
}

const C = {
  ink: "#0c1e28",
  orange: "#fd6600",
  orangeText: "#b84a00",
  muted: "#4b6573",
  line: "#e9dfd3",
  sand: "#f4ede4",
  ivory: "#fbf8f4",
};

function layout(opts: { preheader: string; heading: string; body: string }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.ivory};font-family:Segoe UI,Helvetica,Arial,sans-serif;color:${C.ink};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ivory};padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid ${C.line};border-radius:16px;overflow:hidden;">
<tr><td style="background:${C.ink};padding:20px 28px;border-bottom:4px solid ${C.orange};">
<img src="${site.url}/brand/logo-horizontal.png" alt="${esc(site.legalName)}" height="40" style="display:block;height:40px;border:0;">
</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${C.ink};">${esc(opts.heading)}</h1>
${opts.body}
</td></tr>
<tr><td style="background:${C.sand};padding:18px 28px;font-size:12px;line-height:1.6;color:${C.muted};">
<strong style="color:${C.ink};">${esc(site.legalName)}</strong><br>
${esc(site.address.full)}<br>
${site.contact.telephones.map((t) => esc(t.display)).join(" · ")} · ${esc(site.contact.email)}
</td></tr></table></td></tr></table></body></html>`;
}

const p = (html: string) =>
  `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;">${html}</p>`;
const button = (href: string, label: string) =>
  `<p style="margin:20px 0;"><a href="${esc(href)}" style="display:inline-block;background:${C.orange};color:${C.ink};text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;">${esc(label)}</a></p>`;

// ── orders ──────────────────────────────────────────────────────────────────

export interface OrderForEmail {
  orderNumber: string;
  token: string;
  customerName: string;
  company: string | null;
  email: string;
  phone: string;
  fulfillment: "DELIVERY" | "PICKUP";
  paymentMethod: "PAYMONGO" | "GCASH" | "BANK_TRANSFER" | "COD" | "PAY_ON_PICKUP";
  addressLine: string | null;
  /** Delivery extras, shown to the company so the team can schedule the trip */
  landmark?: string | null;
  siteContactName?: string | null;
  siteContactPhone?: string | null;
  /** YYYY-MM-DD */
  preferredDate?: string | null;
  customerType?: keyof typeof CUSTOMER_TYPES | null;
  tin?: string | null;
  customerNotes: string | null;
  subtotalCentavos: number;
  deliveryFeeCentavos: number | null;
  vatCentavos: number;
  vatMode: "INCLUSIVE" | "EXCLUSIVE";
  totalCentavos: number;
  paymongoPaymentMethodUsed?: string | null;
  items: {
    productCode: string | null;
    productName: string;
    colorName: string | null;
    customColorCode: string | null;
    unit: string;
    quantity: number;
    unitPriceCentavos: number;
    lineTotalCentavos: number;
  }[];
}

export interface BankAccount {
  bank: string;
  accountName: string;
  accountNumber: string;
  branch?: string;
}

export interface GcashAccount {
  accountName: string;
  number: string;
}

const PAYMENT_NAMES: Record<OrderForEmail["paymentMethod"], string> = {
  PAYMONGO: "Online payment (PayMongo)",
  GCASH: "GCash",
  BANK_TRANSFER: "Bank-to-bank transfer",
  COD: "Cash on delivery",
  PAY_ON_PICKUP: "Pay on pick-up",
};

function orderUrl(o: OrderForEmail) {
  return `${site.url}/order/${o.token}`;
}

function itemsTable(o: OrderForEmail): string {
  const rows = o.items
    .map((i) => {
      const detail = [
        i.productCode,
        i.colorName,
        i.customColorCode,
        `${peso(i.unitPriceCentavos)} / ${i.unit}`,
      ]
        .filter(Boolean)
        .map(esc)
        .join(" · ");
      return `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:14px;"><strong>${i.quantity} × ${esc(i.productName)}</strong><br><span style="color:${C.muted};font-size:12px;">${detail}</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:14px;white-space:nowrap;"><strong>${peso(i.lineTotalCentavos)}</strong></td></tr>`;
    })
    .join("");
  const delivery =
    o.fulfillment === "PICKUP"
      ? "Free pick-up"
      : o.deliveryFeeCentavos === null
        ? "To be confirmed"
        : peso(o.deliveryFeeCentavos);
  const sum = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;font-size:14px;color:${bold ? C.ink : C.muted};${bold ? "font-weight:700;font-size:16px;" : ""}">${label}</td><td align="right" style="padding:4px 0;font-size:14px;${bold ? "font-weight:700;font-size:16px;" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${sum("Subtotal", peso(o.subtotalCentavos))}
${sum("Delivery", esc(delivery))}
${sum(o.vatMode === "INCLUSIVE" ? "VAT included (12%)" : "VAT (12%)", peso(o.vatCentavos))}
${sum("Total", peso(o.totalCentavos), true)}
</table>`;
}

function detailsBlock(o: OrderForEmail): string {
  const where =
    o.fulfillment === "PICKUP" ? "Pick-up at our Naic, Cavite plant" : esc(o.addressLine ?? "");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:${C.sand};border-radius:12px;"><tr><td style="padding:14px 16px;font-size:13px;line-height:1.6;">
<strong>Customer:</strong> ${esc(o.customerName)}${o.company ? `, ${esc(o.company)}` : ""} · ${esc(o.email)} · ${esc(o.phone)}<br>
${o.customerType ? `<strong>Customer type:</strong> ${esc(CUSTOMER_TYPES[o.customerType])}${o.tin ? ` · TIN ${esc(o.tin)}` : ""}<br>` : ""}
<strong>${o.fulfillment === "PICKUP" ? "Pick-up" : "Delivery to"}:</strong> ${where}<br>
${o.fulfillment === "DELIVERY" && o.landmark ? `<strong>Landmark / delivery notes:</strong> ${esc(o.landmark)}<br>` : ""}
${o.fulfillment === "DELIVERY" && (o.siteContactName || o.siteContactPhone) ? `<strong>Receiver at site:</strong> ${esc([o.siteContactName, o.siteContactPhone].filter(Boolean).join(" · "))}<br>` : ""}
${o.preferredDate ? `<strong>Preferred date:</strong> ${esc(o.preferredDate)}<br>` : ""}
<strong>Payment:</strong> ${esc(PAYMENT_NAMES[o.paymentMethod])}
${o.customerNotes ? `<br><strong>Notes:</strong> ${esc(o.customerNotes)}` : ""}
</td></tr></table>`;
}

function paymentNext(
  o: OrderForEmail,
  bankAccounts: BankAccount[],
  gcashAccounts: GcashAccount[],
): string {
  const extraFee =
    o.deliveryFeeCentavos === null && o.fulfillment === "DELIVERY"
      ? " (plus the delivery fee we'll confirm)"
      : "";
  switch (o.paymentMethod) {
    case "GCASH":
      return (
        p(
          `Open GCash &rarr; <strong>Send Money</strong> and send <strong>${peso(o.totalCentavos)}</strong>${extraFee} to the number below. Put your order number <strong>${esc(o.orderNumber)}</strong> in the message:`,
        ) +
        gcashAccounts
          .map(
            (g) =>
              `<p style="margin:0 0 10px;padding:12px 14px;border:1px solid ${C.line};border-radius:10px;font-size:14px;line-height:1.5;"><span style="color:${C.muted};font-size:12px;">GCASH</span><br><strong style="font-family:Consolas,monospace;font-size:17px;">${esc(g.number)}</strong><br>${esc(g.accountName)}</p>`,
          )
          .join("") +
        p("Then upload the screenshot of the GCash confirmation on your order page:") +
        button(orderUrl(o), "Upload GCash screenshot")
      );
    case "BANK_TRANSFER":
      return (
        p(
          `Please transfer <strong>${peso(o.totalCentavos)}</strong>${o.deliveryFeeCentavos === null && o.fulfillment === "DELIVERY" ? " (plus the delivery fee we'll confirm)" : ""} using your order number <strong>${esc(o.orderNumber)}</strong> as the reference:`,
        ) +
        bankAccounts
          .map(
            (b) =>
              `<p style="margin:0 0 10px;padding:12px 14px;border:1px solid ${C.line};border-radius:10px;font-size:14px;line-height:1.5;"><strong>${esc(b.bank)}</strong><br>${esc(b.accountName)}<br><span style="font-family:Consolas,monospace;">${esc(b.accountNumber)}</span>${b.branch ? `<br><span style="color:${C.muted};">${esc(b.branch)}</span>` : ""}</p>`,
          )
          .join("") +
        p("Then upload your proof of payment on your order page:") +
        button(orderUrl(o), "Upload proof of payment")
      );
    case "PAYMONGO":
      return (
        p("If you haven't finished paying online, you can pay from your order page:") +
        button(orderUrl(o), "Pay online")
      );
    case "COD":
      return p(
        `Please prepare <strong>${peso(o.totalCentavos)}</strong> in cash for the driver. We'll call you to schedule the delivery.`,
      );
    case "PAY_ON_PICKUP":
      return p(
        `Pay <strong>${peso(o.totalCentavos)}</strong> when you collect. We'll email you when your order is ready for pick-up.`,
      );
  }
}

export function orderConfirmationEmail(
  o: OrderForEmail,
  bankAccounts: BankAccount[],
  gcashAccounts: GcashAccount[] = [],
): RenderedEmail {
  const first = o.customerName.split(" ")[0] ?? o.customerName;
  const body =
    p(
      `Hi ${esc(first)}, thank you for your order! Here is your order <strong>${esc(o.orderNumber)}</strong>. A PDF copy is attached.`,
    ) +
    itemsTable(o) +
    detailsBlock(o) +
    paymentNext(o, bankAccounts, gcashAccounts) +
    p(
      `Custom colors are confirmed by our team before production. You can check your order anytime at <a href="${esc(orderUrl(o))}" style="color:${C.orangeText};">your order page</a>.`,
    );
  return {
    subject: `Order confirmed — your COVERALL order ${o.orderNumber}`,
    html: layout({
      preheader: `Order ${o.orderNumber} — ${peso(o.totalCentavos)}`,
      heading: "Thank you for your order",
      body,
    }),
    text: `Thank you for your order ${o.orderNumber}.\nTotal: ${peso(o.totalCentavos)}\nPayment: ${PAYMENT_NAMES[o.paymentMethod]}\nView your order: ${orderUrl(o)}\n\n${site.legalName} · ${site.contact.telephone.display}`,
  };
}

export function newOrderCompanyEmail(o: OrderForEmail): RenderedEmail {
  const body =
    p(
      `New online order <strong>${esc(o.orderNumber)}</strong> — <strong>${peso(o.totalCentavos)}</strong>, ${esc(PAYMENT_NAMES[o.paymentMethod])}.`,
    ) +
    detailsBlock(o) +
    itemsTable(o) +
    (o.fulfillment === "DELIVERY" && o.deliveryFeeCentavos === null
      ? p("<strong>Action needed:</strong> confirm the delivery fee with the customer.")
      : "") +
    p(
      `The PDF order form is attached. Customer link: <a href="${esc(orderUrl(o))}">${esc(orderUrl(o))}</a>`,
    );
  return {
    subject: `[Website Order] ${o.orderNumber} — ${o.customerName} · ${peso(o.totalCentavos)} · ${PAYMENT_NAMES[o.paymentMethod]} · ${o.fulfillment === "PICKUP" ? "Pick-up" : "Delivery"}`,
    html: layout({
      preheader: `${o.customerName} · ${peso(o.totalCentavos)}`,
      heading: `New order ${o.orderNumber}`,
      body,
    }),
    text: `New order ${o.orderNumber}\n${o.customerName} · ${o.email} · ${o.phone}\nTotal: ${peso(o.totalCentavos)} · ${PAYMENT_NAMES[o.paymentMethod]}\n${orderUrl(o)}`,
  };
}

export function paymentReceivedEmail(
  o: OrderForEmail,
  audience: "customer" | "company",
): RenderedEmail {
  const via = o.paymongoPaymentMethodUsed ? ` via ${esc(o.paymongoPaymentMethodUsed)}` : "";
  const body =
    audience === "customer"
      ? p(
          `We've received your payment of <strong>${peso(o.totalCentavos)}</strong>${via} for order <strong>${esc(o.orderNumber)}</strong>. We'll prepare your order and keep you updated.`,
        ) + button(orderUrl(o), "View your order")
      : p(
          `Order <strong>${esc(o.orderNumber)}</strong> was paid online: <strong>${peso(o.totalCentavos)}</strong>${via}.`,
        ) + detailsBlock(o);
  return {
    subject:
      audience === "customer"
        ? `Payment received — COVERALL order ${o.orderNumber}`
        : `[Website Order] PAID ${o.orderNumber} — ${o.customerName} · ${peso(o.totalCentavos)}`,
    html: layout({
      preheader: `Payment received for ${o.orderNumber}`,
      heading: "Payment received",
      body,
    }),
    text: `Payment of ${peso(o.totalCentavos)} received for order ${o.orderNumber}.\n${orderUrl(o)}`,
  };
}

export function proofUploadedCompanyEmail(o: OrderForEmail): RenderedEmail {
  const body =
    p(
      `The customer uploaded a proof of payment for order <strong>${esc(o.orderNumber)}</strong> (${peso(o.totalCentavos)}). Please verify it in the GCash or bank account and update the order.`,
    ) + detailsBlock(o);
  return {
    subject: `[Website Order] Proof of payment to verify — ${o.orderNumber} · ${o.customerName} · ${peso(o.totalCentavos)}`,
    html: layout({
      preheader: `Verify payment for ${o.orderNumber}`,
      heading: "Proof of payment to verify",
      body,
    }),
    text: `Proof of payment uploaded for order ${o.orderNumber} (${peso(o.totalCentavos)}).`,
  };
}

// ── leads ───────────────────────────────────────────────────────────────────

export interface LeadForEmail {
  reference: string;
  type: "SITE_INSPECTION" | "QUOTATION" | "DEALER_APPLICATION" | "CONTACT";
  name: string;
  company: string | null;
  email: string;
  phone: string;
  message: string | null;
  /** Extra labelled fields (project address, items, business details, …) */
  details: [label: string, value: string][];
  uploadCount: number;
}

const LEAD_TITLES: Record<LeadForEmail["type"], string> = {
  SITE_INSPECTION: "Free site inspection request",
  QUOTATION: "Quotation request",
  DEALER_APPLICATION: "Agent application",
  CONTACT: "Inquiry",
};

/** Bracketed tag at the start of the team's subject line, one per website form. */
const LEAD_TAGS: Record<LeadForEmail["type"], string> = {
  SITE_INSPECTION: "[Inspection Request]",
  QUOTATION: "[Quotation Request]",
  DEALER_APPLICATION: "[Agent Application]",
  CONTACT: "[Website Inquiry]",
};

/** One key detail for the subject so the team can tell requests apart in the inbox. */
function leadSubjectDetail(l: LeadForEmail): string {
  const d = (label: string) => l.details.find(([k]) => k === label)?.[1];
  const firstLine = (s: string | null | undefined, n = 60) => {
    const t = (s ?? "").split("\n")[0]!.trim();
    return t.length > n ? `${t.slice(0, n - 1)}…` : t;
  };
  switch (l.type) {
    case "SITE_INSPECTION":
      return [d("Type of work"), firstLine(d("Project address"), 40)].filter(Boolean).join(" · ");
    case "QUOTATION": {
      const items = d("Products")?.split("\n") ?? [];
      return items.length
        ? `${firstLine(items[0], 40)}${items.length > 1 ? ` +${items.length - 1} more` : ""}`
        : "";
    }
    case "DEALER_APPLICATION":
      return d("Based in") ?? "";
    case "CONTACT": {
      const subj = /^Subject:\s*(.+)$/m.exec(l.message ?? "")?.[1];
      return firstLine(subj ?? l.message, 60);
    }
  }
}

function leadTable(l: LeadForEmail): string {
  const rows: [string, string][] = [
    ["Reference", l.reference],
    ["Name", l.name],
    ...(l.company ? ([["Company", l.company]] as [string, string][]) : []),
    ["Email", l.email || "— (not given)"],
    ["Phone", l.phone || "— (not given)"],
    ...l.details,
    ...(l.message ? ([["Message", l.message]] as [string, string][]) : []),
    ...(l.uploadCount
      ? ([["Attachments", `${l.uploadCount} file(s) stored with the lead`]] as [string, string][])
      : []),
  ];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;border-collapse:collapse;">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 10px 8px 0;border-bottom:1px solid ${C.line};font-size:13px;color:${C.muted};vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid ${C.line};font-size:14px;white-space:pre-line;">${esc(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

export function leadCompanyEmail(l: LeadForEmail): RenderedEmail {
  const title = LEAD_TITLES[l.type];
  return {
    subject: [
      `${LEAD_TAGS[l.type]} ${l.reference} — ${l.name}${l.company ? ` (${l.company})` : ""}`,
      leadSubjectDetail(l),
    ]
      .filter(Boolean)
      .join(" · "),
    html: layout({
      preheader: `${title} from ${l.name}`,
      heading: `New ${title.toLowerCase()}`,
      body: leadTable(l) + p("Reply to this email to answer the customer directly."),
    }),
    text: `${title} ${l.reference}\n${l.name} · ${l.email} · ${l.phone}\n${l.details.map(([k, v]) => `${k}: ${v}`).join("\n")}\n${l.message ?? ""}`,
  };
}

const ACK: Record<LeadForEmail["type"], string> = {
  SITE_INSPECTION:
    "Our team will call or email you within one business day to schedule your free site inspection.",
  QUOTATION: "Our sales team will email your quotation, usually within one business day.",
  DEALER_APPLICATION:
    "Welcome to the COVERALL Agent Program. Our team will call you to walk you through referrals and commissions.",
  CONTACT: "We usually reply within one business day.",
};

export function leadAcknowledgementEmail(l: LeadForEmail): RenderedEmail {
  const title = LEAD_TITLES[l.type];
  const first = l.name.split(" ")[0] ?? l.name;
  const body =
    p(
      `Hi ${esc(first)}, thank you for contacting ${esc(site.brandName)}. We received your ${esc(title.toLowerCase())} — reference <strong>${esc(l.reference)}</strong>.`,
    ) +
    p(esc(ACK[l.type])) +
    p(`Need us sooner? Call ${esc(site.contact.telephone.display)} or reply to this email.`);
  return {
    subject: `We received your ${title.toLowerCase()} — COVERALL reference ${l.reference}`,
    html: layout({
      preheader: `Reference ${l.reference}`,
      heading: "Thank you — we got your request",
      body,
    }),
    text: `Thank you, we received your ${title.toLowerCase()} (reference ${l.reference}). ${ACK[l.type]}`,
  };
}

// ── order status updates (set by the CRM through /api/v1) ──────────────────

export function orderStatusEmail(
  o: OrderForEmail,
  status: { title: string; body: string },
  note: string | null,
): RenderedEmail {
  const first = o.customerName.split(" ")[0] ?? o.customerName;
  const body =
    p(`Hi ${esc(first)}, here's an update on your order <strong>${esc(o.orderNumber)}</strong>:`) +
    `<p style="margin:0 0 14px;padding:14px 16px;background:${C.sand};border-radius:12px;font-size:16px;"><strong>${esc(status.title)}</strong><br><span style="font-size:14px;">${esc(status.body)}</span></p>` +
    (note ? p(esc(note)) : "") +
    button(orderUrl(o), "View your order");
  return {
    subject: `Order ${o.orderNumber}: ${status.title}`,
    html: layout({ preheader: `${status.title} — ${o.orderNumber}`, heading: status.title, body }),
    text: `Order ${o.orderNumber}: ${status.title}\n${status.body}${note ? `\n${note}` : ""}\n${orderUrl(o)}`,
  };
}
