import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

import { site } from "@/config/site";
import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/settings";

/**
 * Printable order form (letterhead, customer, delivery, items, totals, payment details).
 * The built-in PDF font has no peso sign, so amounts read "PHP 1,250.00".
 */
export function php(centavos: number): string {
  return `PHP ${new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(centavos / 100)}`;
}

// Never hyphenate words (addresses and product names read badly when split).
Font.registerHyphenationCallback((word) => [word]);

const INK = "#0c1e28";
const ORANGE = "#fd6600";
const MUTED = "#4b6573";
const LINE = "#e9dfd3";

const s = StyleSheet.create({
  page: { padding: 36, fontSize: 9.5, color: INK, fontFamily: "Helvetica" },
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 3,
    borderBottomColor: ORANGE,
    paddingBottom: 12,
  },
  logo: { width: 190, height: 44, objectFit: "contain" },
  company: { fontSize: 8, color: MUTED, textAlign: "right", lineHeight: 1.4 },
  title: { fontSize: 18, fontFamily: "Helvetica-Bold", marginTop: 18 },
  meta: { flexDirection: "row", gap: 24, marginTop: 6, color: MUTED },
  boxes: { flexDirection: "row", gap: 12, marginTop: 16 },
  box: {
    flex: 1,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 6,
    padding: 10,
    gap: 2,
  },
  label: {
    fontSize: 7.5,
    color: MUTED,
    fontFamily: "Helvetica-Bold",
    marginBottom: 3,
    letterSpacing: 0.6,
  },
  table: { marginTop: 18 },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: LINE, paddingVertical: 6 },
  th: { fontFamily: "Helvetica-Bold", fontSize: 8, color: MUTED },
  cItem: { flex: 1 },
  cQty: { width: 40, textAlign: "right" },
  cUnit: { width: 80, textAlign: "right" },
  cTotal: { width: 85, textAlign: "right" },
  totals: { marginTop: 10, marginLeft: "auto", width: 230 },
  tRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2.5 },
  grand: {
    borderTopWidth: 1.5,
    borderTopColor: INK,
    marginTop: 4,
    paddingTop: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
  },
  note: {
    marginTop: 18,
    padding: 10,
    backgroundColor: "#f4ede4",
    borderRadius: 6,
  },
  foot: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    fontSize: 7.5,
    color: MUTED,
    textAlign: "center",
  },
});

const PAYMENT: Record<string, string> = {
  PAYMONGO: "Online payment (PayMongo)",
  GCASH: "GCash",
  BANK_TRANSFER: "Bank-to-bank transfer",
  COD: "Cash on delivery",
  PAY_ON_PICKUP: "Pay on pick-up",
};
const PAY_STATUS: Record<string, string> = {
  UNPAID: "Unpaid",
  AWAITING_VERIFICATION: "Proof received - verifying",
  PAID: "Paid",
  FAILED: "Payment failed",
  REFUNDED: "Refunded",
};

let logoCache: Buffer | null = null;
async function logo(): Promise<Buffer | null> {
  if (logoCache) return logoCache;
  try {
    logoCache = await readFile(join(process.cwd(), "public", "brand", "logo-horizontal.png"));
  } catch {
    logoCache = null;
  }
  return logoCache;
}

export async function renderOrderPdf(
  orderId: string,
): Promise<{ filename: string; content: Buffer } | null> {
  const o = await db.order.findUnique({
    where: { id: orderId },
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (!o) return null;
  const [settings, logoData] = await Promise.all([getStoreSettings(), logo()]);
  const created = o.createdAt.toLocaleString("en-PH", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: site.timeZone,
  });
  const address =
    o.fulfillment === "PICKUP"
      ? settings.pickup.address
      : [o.street, o.barangayName, o.cityName, o.provinceName, o.regionName, o.postalCode]
          .filter(Boolean)
          .join(", ");

  const doc = (
    <Document title={`Order ${o.orderNumber}`} author={site.legalName}>
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          {logoData ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf <Image> (PDF), not an HTML img
            <Image src={{ data: logoData, format: "png" }} style={s.logo} />
          ) : (
            <Text style={s.title}>{site.legalName}</Text>
          )}
          <Text style={s.company}>
            {site.legalName}
            {"\n"}
            {site.address.full}
            {"\n"}
            {site.contact.telephones.map((t) => t.display).join(" / ")}
            {"\n"}
            {site.contact.email}
          </Text>
        </View>

        <Text style={s.title}>ORDER FORM</Text>
        <View style={s.meta}>
          <Text>Order no. {o.orderNumber}</Text>
          <Text>Date: {created}</Text>
          <Text>Payment: {PAY_STATUS[o.paymentStatus] ?? o.paymentStatus}</Text>
        </View>

        <View style={s.boxes}>
          <View style={s.box}>
            <Text style={s.label}>CUSTOMER</Text>
            <Text>{o.customerName}</Text>
            {o.company ? <Text>{o.company}</Text> : null}
            <Text>{o.email}</Text>
            <Text>{o.phone}</Text>
            {o.tin ? <Text>TIN: {o.tin}</Text> : null}
          </View>
          <View style={s.box}>
            <Text style={s.label}>{o.fulfillment === "PICKUP" ? "PICK-UP" : "DELIVER TO"}</Text>
            <Text>{address}</Text>
            {o.landmark ? <Text>Landmark: {o.landmark}</Text> : null}
            {o.siteContactName ? (
              <Text>
                Receiver: {o.siteContactName} {o.siteContactPhone ?? ""}
              </Text>
            ) : null}
            {o.preferredDate ? (
              <Text>Preferred date: {o.preferredDate.toISOString().slice(0, 10)}</Text>
            ) : null}
          </View>
          <View style={s.box}>
            <Text style={s.label}>PAYMENT</Text>
            <Text>{PAYMENT[o.paymentMethod] ?? o.paymentMethod}</Text>
            {o.paymongoPaymentMethodUsed ? (
              <Text>Paid via {o.paymongoPaymentMethodUsed}</Text>
            ) : null}
          </View>
        </View>

        <View style={s.table}>
          <View style={s.tr}>
            <Text style={[s.th, s.cItem]}>ITEM</Text>
            <Text style={[s.th, s.cQty]}>QTY</Text>
            <Text style={[s.th, s.cUnit]}>UNIT PRICE</Text>
            <Text style={[s.th, s.cTotal]}>AMOUNT</Text>
          </View>
          {o.items.map((i) => (
            <View key={i.id} style={s.tr} wrap={false}>
              <View style={s.cItem}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>
                  {[i.productCode, i.productName].filter(Boolean).join("  ")}
                </Text>
                <Text style={{ color: MUTED, fontSize: 8 }}>
                  {[
                    i.colorName && `Color: ${i.colorName}`,
                    i.customColorCode && `Code: ${i.customColorCode}`,
                    `per ${i.unit}`,
                  ]
                    .filter(Boolean)
                    .join("  ·  ")}
                </Text>
              </View>
              <Text style={s.cQty}>{i.quantity}</Text>
              <Text style={s.cUnit}>{php(i.unitPriceCentavos)}</Text>
              <Text style={s.cTotal}>{php(i.lineTotalCentavos)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals}>
          <View style={s.tRow}>
            <Text>Subtotal</Text>
            <Text>{php(o.subtotalCentavos)}</Text>
          </View>
          <View style={s.tRow}>
            <Text>Delivery</Text>
            <Text>
              {o.fulfillment === "PICKUP"
                ? "Free pick-up"
                : o.deliveryFeeCentavos === null
                  ? "To be confirmed"
                  : php(o.deliveryFeeCentavos)}
            </Text>
          </View>
          <View style={s.tRow}>
            <Text style={{ color: MUTED }}>
              {o.vatMode === "INCLUSIVE" ? "VAT included (12%)" : "VAT (12%)"}
            </Text>
            <Text style={{ color: MUTED }}>{php(o.vatCentavos)}</Text>
          </View>
          <View style={[s.tRow, s.grand]}>
            <Text>TOTAL</Text>
            <Text>{php(o.totalCentavos)}</Text>
          </View>
        </View>

        {o.paymentMethod === "GCASH" && o.paymentStatus !== "PAID" ? (
          <View style={s.note}>
            <Text style={s.label}>GCASH — Send Money; put {o.orderNumber} in the message</Text>
            {settings.gcashAccounts.map((g) => (
              <Text key={g.number}>
                {g.number} · {g.accountName}
              </Text>
            ))}
          </View>
        ) : null}

        {o.paymentMethod === "BANK_TRANSFER" && o.paymentStatus !== "PAID" ? (
          <View style={s.note}>
            <Text style={s.label}>BANK DETAILS — use {o.orderNumber} as the reference</Text>
            {settings.bankAccounts.map((b) => (
              <Text key={b.accountNumber}>
                {b.bank} · {b.accountName} · {b.accountNumber}
                {b.branch ? ` · ${b.branch}` : ""}
              </Text>
            ))}
          </View>
        ) : null}

        {o.customerNotes ? (
          <View style={s.note}>
            <Text style={s.label}>CUSTOMER NOTES</Text>
            <Text>{o.customerNotes}</Text>
          </View>
        ) : null}

        <Text style={s.note}>
          Custom colors are confirmed by our team before production. Prices are in Philippine pesos
          {o.vatMode === "INCLUSIVE" ? " and include 12% VAT" : ""}. This order form is not an
          official receipt.
        </Text>

        <Text style={s.foot} fixed>
          {site.legalName} · {site.url.replace(/^https?:\/\//, "")} · Order {o.orderNumber}
        </Text>
      </Page>
    </Document>
  );

  const content = await renderToBuffer(doc);
  return { filename: `${o.orderNumber}.pdf`, content: Buffer.from(content) };
}
