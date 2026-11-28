/**
 * Store defaults. These seed the DB (DeliveryZone, Setting) and act as fallbacks;
 * once seeded, admins edit the live values in /admin/settings.
 * All money in CENTAVOS.
 */

export type VatModeConfig = "inclusive" | "exclusive";

export interface DeliveryZoneConfig {
  code: string;
  name: string;
  /** null → "quote on confirmation" */
  feeCentavos: number | null;
  codAllowed: boolean;
  /** PSGC region codes fully inside this zone */
  regionCodes: string[];
  /** PSGC province codes inside this zone (for regions split across zones) */
  provinceCodes: string[];
}

export interface GcashAccountConfig {
  accountName: string;
  /** Mobile number registered to GCash, e.g. "0917 123 4567" */
  number: string;
}

export interface BankAccountConfig {
  bank: string;
  accountName: string;
  accountNumber: string;
  branch?: string;
}

export const storeConfig = {
  vat: {
    mode: "inclusive" as VatModeConfig,
    /** basis points: 1200 = 12% */
    rateBps: 1200,
  },

  /** Minimum order subtotal for checkout. 0 = no minimum. TODO: client to confirm. */
  minimumOrderCentavos: 0,

  pickup: {
    enabled: true,
    label: "Free pick-up at our Naic, Cavite plant",
    address: "CPPMI Bldg 1, Coverall Compound, Brgy. Calubcob, Naic, Cavite 4100",
    /** Allow "Pay on Pickup" for pick-up orders (off: pick-up orders pay first by GCash/bank) */
    payOnPickupAllowed: false,
  },

  // PSGC codes (2023+ 10-digit scheme). TODO: client to confirm fees.
  deliveryZones: [
    {
      code: "cavite",
      name: "Cavite",
      feeCentavos: 50_000, // ₱500 — TODO: client to confirm
      codAllowed: true,
      regionCodes: [],
      provinceCodes: ["0402100000"], // Cavite
    },
    {
      code: "metro-manila",
      name: "Metro Manila",
      feeCentavos: 150_000, // ₱1,500 — TODO: client to confirm
      codAllowed: true,
      regionCodes: ["1300000000"], // NCR
      provinceCodes: [],
    },
    {
      code: "rest-of-luzon",
      name: "Rest of Luzon",
      feeCentavos: 300_000, // ₱3,000 — TODO: client to confirm
      codAllowed: false,
      // CAR, I, II, III, IV-A (minus Cavite, matched first), MIMAROPA, V
      regionCodes: [
        "1400000000",
        "0100000000",
        "0200000000",
        "0300000000",
        "0400000000",
        "1700000000",
        "0500000000",
      ],
      provinceCodes: [],
    },
    {
      code: "vis-min",
      name: "Visayas / Mindanao",
      feeCentavos: null, // quote on confirmation
      codAllowed: false,
      regionCodes: [
        "0600000000",
        "0700000000",
        "0800000000",
        "1800000000",
        "0900000000",
        "1000000000",
        "1100000000",
        "1200000000",
        "1600000000",
        "1900000000",
      ],
      provinceCodes: [],
    },
  ] satisfies DeliveryZoneConfig[],

  /**
   * Payment methods offered at checkout (client decision, Nov 2026): GCash Send Money,
   * bank-to-bank transfer and cash on delivery (delivery zones that allow it). PayMongo
   * (cards/Maya) and pay-on-pick-up stay in the code but are not offered.
   */
  paymentMethods: ["GCASH", "BANK_TRANSFER", "COD"] as const,

  /** GCash Send Money details. TODO: client to provide the real GCash number and name. */
  gcashAccounts: [
    {
      accountName: "TODO: GCash account name",
      number: "TODO: 09XX XXX XXXX",
    },
  ] satisfies GcashAccountConfig[],

  /** Shown on checkout + bank-transfer emails. TODO: client to provide real details. */
  bankAccounts: [
    {
      bank: "TODO: Bank name",
      accountName: "Coverall Preventive Products and Maintenance Inc.",
      accountNumber: "TODO: 0000-0000-00",
      branch: "TODO: Branch",
    },
  ] satisfies BankAccountConfig[],

  orderNumberPrefix: "CPPMI",

  /** Uploads (proof of payment, inspection photos) */
  uploads: {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    maxFilesPerForm: 5,
  },

  announcement: {
    enabled: true,
    // A leading all-caps word becomes a badge; the bar adds "Book now" and the phone link.
    text: "FREE site inspection & project quotation",
    href: "/book-inspection",
  },
} as const;

export type StoreConfig = typeof storeConfig;
