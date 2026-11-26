import "server-only";

import { site } from "@/config/site";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/**
 * Public JSON shapes for orders and leads — used by both the outgoing CRM webhook and the
 * /api/v1 REST API, so the CRM handles one schema. Money is integer centavos.
 * Documented in docs/crm-integration.md (API version below).
 */
export const API_VERSION = "2026-11-27";

export const orderInclude = {
  items: { orderBy: { id: "asc" } },
  uploads: { orderBy: { createdAt: "asc" } },
  statusHistory: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

const uploadJson = (u: {
  id: string;
  kind: string;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  createdAt: Date;
}) => ({
  id: u.id,
  kind: u.kind,
  mimeType: u.mimeType,
  sizeBytes: u.sizeBytes,
  originalName: u.originalName,
  createdAt: u.createdAt.toISOString(),
  downloadUrl: `${site.url}/api/v1/uploads/${u.id}`,
});

export function serializeOrder(o: OrderRow) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    fulfillment: o.fulfillment,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    customer: {
      name: o.customerName,
      company: o.company,
      email: o.email,
      phone: o.phone,
      type: o.customerType,
      tin: o.tin,
    },
    delivery:
      o.fulfillment === "DELIVERY"
        ? {
            zone: o.deliveryZoneCode,
            region: { code: o.regionCode, name: o.regionName },
            province: o.provinceCode ? { code: o.provinceCode, name: o.provinceName } : null,
            city: { code: o.cityCode, name: o.cityName },
            barangay: { code: o.barangayCode, name: o.barangayName },
            street: o.street,
            landmark: o.landmark,
            postalCode: o.postalCode,
            preferredDate: o.preferredDate?.toISOString().slice(0, 10) ?? null,
            siteContact:
              o.siteContactName || o.siteContactPhone
                ? { name: o.siteContactName, phone: o.siteContactPhone }
                : null,
          }
        : null,
    items: o.items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      productCode: i.productCode,
      productName: i.productName,
      variantKind: i.variantKind,
      colorName: i.colorName,
      colorHex: i.colorHex,
      customColorCode: i.customColorCode,
      unit: i.unit,
      quantity: i.quantity,
      unitPriceCentavos: i.unitPriceCentavos,
      lineTotalCentavos: i.lineTotalCentavos,
    })),
    amounts: {
      currency: "PHP",
      subtotalCentavos: o.subtotalCentavos,
      deliveryFeeCentavos: o.deliveryFeeCentavos,
      discountCentavos: o.discountCentavos,
      vatMode: o.vatMode,
      vatRateBps: o.vatRateBps,
      vatCentavos: o.vatCentavos,
      totalCentavos: o.totalCentavos,
    },
    payment: {
      paymongoCheckoutSessionId: o.paymongoCheckoutSessionId,
      paymongoPaymentId: o.paymongoPaymentId,
      methodUsed: o.paymongoPaymentMethodUsed,
      reference: o.paymongoReference,
    },
    notes: { customer: o.customerNotes, admin: o.adminNotes },
    uploads: o.uploads.map(uploadJson),
    history: o.statusHistory.map((h) => ({
      from: h.fromStatus,
      to: h.toStatus,
      actor: h.actorType,
      note: h.note,
      at: h.createdAt.toISOString(),
    })),
    links: {
      customerPage: `${site.url}/order/${o.publicToken}`,
      pdf: `${site.url}/api/orders/${o.publicToken}/pdf`,
    },
  };
}

export const leadInclude = {
  inspection: true,
  dealerApplication: true,
  quoteItems: { orderBy: { id: "asc" } },
  uploads: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.LeadInclude;

type LeadRow = Prisma.LeadGetPayload<{ include: typeof leadInclude }>;

export function serializeLead(l: LeadRow) {
  return {
    id: l.id,
    reference: l.reference,
    type: l.type,
    status: l.status,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
    contact: { name: l.name, company: l.company, email: l.email, phone: l.phone },
    message: l.message,
    adminNotes: l.adminNotes,
    consentAt: l.consentAt.toISOString(),
    inspection: l.inspection
      ? {
          projectAddress: l.inspection.projectAddress,
          projectType: l.inspection.projectType,
          approxAreaSqm: l.inspection.approxAreaSqm,
          preferredDate: l.inspection.preferredDate?.toISOString().slice(0, 10) ?? null,
        }
      : null,
    quoteItems: l.quoteItems.map((q) => ({
      productId: q.productId,
      productName: q.productName,
      colorName: q.colorName,
      unit: q.unit,
      quantity: q.quantity,
      note: q.note,
    })),
    dealerApplication: l.dealerApplication
      ? {
          businessName: l.dealerApplication.businessName,
          businessType: l.dealerApplication.businessType,
          businessAddress: l.dealerApplication.businessAddress,
          tin: l.dealerApplication.tin,
          yearsInBusiness: l.dealerApplication.yearsInBusiness,
          areasCovered: l.dealerApplication.areasCovered,
          estMonthlyVolume: l.dealerApplication.estMonthlyVolume,
        }
      : null,
    uploads: l.uploads.map(uploadJson),
  };
}

export async function loadOrderJson(orderId: string) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: orderInclude });
  return o ? serializeOrder(o) : null;
}

export async function loadLeadJson(leadId: string) {
  const l = await db.lead.findUnique({ where: { id: leadId }, include: leadInclude });
  return l ? serializeLead(l) : null;
}
