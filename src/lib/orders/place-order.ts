import "server-only";

import { randomBytes } from "node:crypto";

import {
  allowedPaymentMethods,
  computeTotals,
  normalizePhMobile,
  resolveZone,
} from "@/lib/checkout/rules";
import type { CheckoutData, PlaceOrderResult } from "@/lib/checkout/schema";
import { db } from "@/lib/db";
import { onOrderCreated } from "@/lib/orders/events";
import { startOnlinePayment } from "@/lib/orders/payments";
import { isPaymongoConfigured } from "@/lib/env";
import { formatPHP } from "@/lib/money";
import { unitPriceFor } from "@/lib/pricing";
import { getBarangays, getCities, getProvinces, getRegions, type PsgcPlace } from "@/lib/psgc";
import { manilaDateKey, nextReference } from "@/lib/references";
import { getDeliveryZones, getStoreSettings } from "@/lib/settings";

const FIXED_COLORS = {
  WHITE: { name: "White", hex: "#F7F6F2" },
  BLACK: { name: "Black", hex: "#1D1F20" },
} as const;

interface PricedLine {
  productId: string;
  variantId: string;
  productCode: string | null;
  productName: string;
  variantKind: "STANDARD" | "WHITE" | "BLACK" | "CUSTOM";
  variantName: string;
  colorName: string | null;
  colorHex: string | null;
  customColorCode: string | null;
  unit: string;
  quantity: number;
  unitPriceCentavos: number;
  lineTotalCentavos: number;
}

type LineError = { variantId: string; message: string };

/** Prices and validates basket lines from the database. */
export async function priceLines(
  lines: CheckoutData["lines"],
): Promise<{ lines: PricedLine[]; errors: LineError[] }> {
  const variants = await db.productVariant.findMany({
    where: { id: { in: [...new Set(lines.map((l) => l.variantId))] } },
    select: {
      id: true,
      kind: true,
      name: true,
      unit: true,
      priceCentavos: true,
      dealerPriceCentavos: true,
      isAvailable: true,
      product: {
        select: {
          id: true,
          code: true,
          name: true,
          unit: true,
          isActive: true,
          isAvailable: true,
          isQuoteOnly: true,
          hasColorSwatches: true,
          colors: {
            where: { isActive: true },
            select: { name: true, hex: true, priceCentavos: true },
          },
        },
      },
    },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));
  const errors: LineError[] = [];
  const merged = new Map<string, PricedLine>();

  for (const line of lines) {
    const v = byId.get(line.variantId);
    const p = v?.product;
    if (!v || !p || !p.isActive) {
      errors.push({ variantId: line.variantId, message: "This product is no longer available." });
      continue;
    }
    let price = p.isQuoteOnly ? null : unitPriceFor(v, { isDealer: false });
    if (price === null) {
      errors.push({ variantId: v.id, message: `${p.name} is sold by quotation only.` });
      continue;
    }
    if (!v.isAvailable || !p.isAvailable) {
      errors.push({ variantId: v.id, message: `${p.name} is currently unavailable.` });
      continue;
    }

    let colorName: string | null = null;
    let colorHex: string | null = null;
    let customColorCode: string | null = null;
    if (p.hasColorSwatches) {
      if (v.kind === "WHITE" || v.kind === "BLACK") {
        ({ name: colorName, hex: colorHex } = FIXED_COLORS[v.kind]);
      } else if (v.kind === "CUSTOM") {
        const named = line.colorName ? p.colors.find((c) => c.name === line.colorName) : undefined;
        if (line.colorName && !named) {
          errors.push({
            variantId: v.id,
            message: `"${line.colorName}" is not a ${p.name} color.`,
          });
          continue;
        }
        customColorCode = line.customColorCode?.trim() || null;
        if (!named && !customColorCode) {
          errors.push({ variantId: v.id, message: `Choose a custom color for ${p.name}.` });
          continue;
        }
        colorName = named?.name ?? null;
        // A named color with its own price (per-color price list) overrides the Custom price
        if (named?.priceCentavos != null) price = named.priceCentavos;
        colorHex =
          named?.hex ?? customColorCode?.match(/#[0-9A-F]{6}/i)?.[0]?.toUpperCase() ?? null;
      }
    }

    const key = [v.id, colorName ?? "", customColorCode?.toLowerCase() ?? ""].join("|");
    const existing = merged.get(key);
    const quantity = Math.min(999, (existing?.quantity ?? 0) + line.quantity);
    merged.set(key, {
      productId: p.id,
      variantId: v.id,
      productCode: p.code,
      productName: p.name,
      variantKind: v.kind,
      variantName: v.name,
      colorName,
      colorHex,
      customColorCode,
      unit: v.unit ?? p.unit,
      quantity,
      unitPriceCentavos: price,
      lineTotalCentavos: price * quantity,
    });
  }
  return { lines: [...merged.values()], errors };
}

/** Confirms the PSGC codes form a real region → (province) → city → barangay chain. */
async function verifyAddress(a: NonNullable<CheckoutData["address"]>) {
  const pick = (list: PsgcPlace[], code: string) => list.find((x) => x.code === code) ?? null;
  const region = pick(await getRegions(), a.regionCode);
  if (!region) return null;
  const provinces = await getProvinces(region.code);
  let province: PsgcPlace | null = null;
  if (provinces.length > 0) {
    province = pick(provinces, a.provinceCode);
    if (!province) return null;
  }
  const city = pick(
    await getCities(province ? { province: province.code } : { region: region.code }),
    a.cityCode,
  );
  if (!city) return null;
  const barangay = pick(await getBarangays(city.code), a.barangayCode);
  if (!barangay) return null;
  return { region, province, city, barangay };
}

export async function placeOrder(data: CheckoutData): Promise<PlaceOrderResult> {
  const phone = normalizePhMobile(data.phone);
  if (!phone)
    return {
      ok: false,
      error: "Check your mobile number.",
      fieldErrors: { phone: "Enter a Philippine mobile number" },
    };

  const [settings, zones] = await Promise.all([getStoreSettings(), getDeliveryZones()]);

  // ── lines ──
  const priced = await priceLines(data.lines);
  if (priced.errors.length) {
    return {
      ok: false,
      error: "Some items in your basket changed. Please review them.",
      lineErrors: priced.errors,
    };
  }
  if (priced.lines.length === 0) return { ok: false, error: "Your basket is empty." };
  const subtotal = priced.lines.reduce((s, l) => s + l.lineTotalCentavos, 0);
  if (subtotal < settings.minimumOrderCentavos) {
    return {
      ok: false,
      error: `The minimum order is ${formatPHP(settings.minimumOrderCentavos)}.`,
    };
  }

  // ── fulfilment ──
  let address: Awaited<ReturnType<typeof verifyAddress>> = null;
  let zone = null;
  if (data.fulfillment === "DELIVERY") {
    if (!data.address) return { ok: false, error: "Enter your delivery address." };
    try {
      address = await verifyAddress(data.address);
    } catch (err) {
      console.error("[checkout] PSGC lookup failed", err);
      return { ok: false, error: "We couldn't check your address right now. Please try again." };
    }
    if (!address) {
      return {
        ok: false,
        error: "Please choose your address again from the lists.",
        fieldErrors: { "address.barangayCode": "Choose from the list" },
      };
    }
    zone = resolveZone(zones, address.region.code10, address.province?.code10 ?? null);
    if (!zone) {
      return {
        ok: false,
        error: "We don't deliver to this area online yet. Choose pick-up or request a quote.",
      };
    }
    if (
      data.address.preferredDate &&
      data.address.preferredDate <=
        manilaDateKey(new Date()).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3")
    ) {
      return {
        ok: false,
        error: "Choose a delivery date after today.",
        fieldErrors: { "address.preferredDate": "Choose a date after today" },
      };
    }
  } else if (!settings.pickup.enabled) {
    return { ok: false, error: "Pick-up is not available right now." };
  }

  const methods = allowedPaymentMethods({
    fulfillment: data.fulfillment,
    zone,
    paymongoEnabled: isPaymongoConfigured(),
    payOnPickupAllowed: settings.pickup.payOnPickupAllowed,
  });
  if (!methods.includes(data.paymentMethod)) {
    return {
      ok: false,
      error: "That payment method isn't available for this order.",
      fieldErrors: { paymentMethod: "Choose another payment method" },
    };
  }

  const totals = computeTotals(subtotal, zone ? zone.feeCentavos : 0, settings.vat);
  const orderNumber = await nextReference("CPPMI");
  const token = randomBytes(24).toString("base64url");
  const now = new Date();

  const order = await db.order.create({
    select: { id: true },
    data: {
      orderNumber,
      publicToken: token,
      paymentMethod: data.paymentMethod,
      fulfillment: data.fulfillment,
      customerName: data.customerName,
      company: data.company ?? null,
      email: data.email.toLowerCase(),
      phone,
      customerType: data.customerType,
      tin: data.tin ?? null,
      ...(address && data.address
        ? {
            deliveryZoneCode: zone?.code ?? null,
            regionCode: address.region.code10,
            regionName: address.region.name,
            provinceCode: address.province?.code10 ?? null,
            provinceName: address.province?.name ?? null,
            cityCode: address.city.code10,
            cityName: address.city.name,
            barangayCode: address.barangay.code10,
            barangayName: address.barangay.name,
            street: data.address.street,
            landmark: data.address.landmark ?? null,
            postalCode: data.address.postalCode ?? null,
            preferredDate: data.address.preferredDate
              ? new Date(`${data.address.preferredDate}T00:00:00Z`)
              : null,
            siteContactName: data.address.siteContactName ?? null,
            siteContactPhone: data.address.siteContactPhone ?? null,
          }
        : {}),
      subtotalCentavos: totals.subtotalCentavos,
      deliveryFeeCentavos: totals.deliveryFeeCentavos,
      vatMode: settings.vat.mode === "inclusive" ? "INCLUSIVE" : "EXCLUSIVE",
      vatRateBps: settings.vat.rateBps,
      vatCentavos: totals.vatCentavos,
      totalCentavos: totals.totalCentavos,
      customerNotes: data.customerNotes ?? null,
      agreedToTermsAt: now,
      items: { create: priced.lines },
      statusHistory: {
        create: { toStatus: "PENDING_PAYMENT", actorType: "CUSTOMER", note: "Order placed online" },
      },
    },
  });

  await onOrderCreated(order.id);

  // Online payment: send the customer straight to PayMongo. If the session can't be created,
  // the order page offers a "Pay now" retry.
  let redirectUrl = `/order/${token}`;
  if (data.paymentMethod === "PAYMONGO") {
    try {
      redirectUrl = await startOnlinePayment(order.id);
    } catch (err) {
      console.error(`[checkout] PayMongo session for ${orderNumber} failed`, err);
    }
  }
  return { ok: true, orderNumber, token, redirectUrl };
}
