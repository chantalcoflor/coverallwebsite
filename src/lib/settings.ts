import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { storeConfig, type BankAccountConfig, type GcashAccountConfig } from "@/config/store";
import type { ZoneRule } from "@/lib/checkout/rules";
import { db } from "@/lib/db";

/**
 * Store settings: database rows (seeded from src/config/store.ts, editable later from the
 * CRM/back office) with config fallbacks. Tagged "settings" / "zones" for revalidation.
 */
export interface StoreSettings {
  vat: { mode: "inclusive" | "exclusive"; rateBps: number };
  minimumOrderCentavos: number;
  pickup: { enabled: boolean; label: string; address: string; payOnPickupAllowed: boolean };
  bankAccounts: BankAccountConfig[];
  gcashAccounts: GcashAccountConfig[];
  announcement: { enabled: boolean; text: string; href: string };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const rows = await db.setting.findMany({
    where: {
      key: {
        in: [
          "vat",
          "minimumOrderCentavos",
          "pickup",
          "bankAccounts",
          "gcashAccounts",
          "announcement",
        ],
      },
    },
  });
  const get = <T>(key: string, fallback: T): T =>
    (rows.find((r) => r.key === key)?.value as T | undefined) ?? fallback;

  return {
    vat: get("vat", storeConfig.vat),
    minimumOrderCentavos: get("minimumOrderCentavos", storeConfig.minimumOrderCentavos),
    pickup: get("pickup", storeConfig.pickup),
    bankAccounts: get("bankAccounts", [...storeConfig.bankAccounts]),
    gcashAccounts: get("gcashAccounts", [...storeConfig.gcashAccounts]),
    announcement: get("announcement", storeConfig.announcement),
  };
}

export async function getDeliveryZones(): Promise<ZoneRule[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("zones");

  const rows = await db.deliveryZone.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      code: true,
      name: true,
      feeCentavos: true,
      codAllowed: true,
      regionCodes: true,
      provinceCodes: true,
    },
  });
  return rows;
}
