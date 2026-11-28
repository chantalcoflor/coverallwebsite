"use server";

import type { z } from "zod";

import {
  contactSchema,
  dealerSchema,
  inspectionSchema,
  quoteSchema,
  type FormResult,
} from "@/lib/forms/schemas";
import { db } from "@/lib/db";
import { onLeadCreated } from "@/lib/leads/events";
import type { Prisma } from "@/generated/prisma/client";
import { nextReference } from "@/lib/references";
import { rateLimit, verifyTurnstile } from "@/lib/security/request-guard";
import { storeUpload, validateUploads } from "@/lib/uploads";

/*
 * Public inquiry forms → Lead rows (+ detail rows and private uploads).
 * The client posts FormData: "payload" (JSON of the form values), optional "files",
 * the honeypot "website" and Turnstile's "cf-turnstile-response".
 * Email notifications (Stage 6) and the CRM webhook (Stage 7) hook in at onLeadCreated().
 */

type LeadKind = "SITE_INSPECTION" | "QUOTATION" | "DEALER_APPLICATION" | "CONTACT";

const PREFIX: Record<LeadKind, string> = {
  SITE_INSPECTION: "INS",
  QUOTATION: "QUO",
  DEALER_APPLICATION: "AGT", // "Become an Agent" applications
  CONTACT: "MSG",
};

const GENERIC_ERROR = "Something went wrong on our side. Please try again or call us.";

async function guard<S extends z.ZodType>(
  kind: LeadKind,
  schema: S,
  formData: FormData,
): Promise<{ ok: true; data: z.output<S> } | { ok: false; result: FormResult }> {
  // Honeypot: real visitors never fill the hidden "website" field. Pretend success.
  if (String(formData.get("website") ?? "") !== "") {
    return { ok: false, result: { ok: true, reference: "RECEIVED" } };
  }
  if (!(await rateLimit(`form:${kind}`, { limit: 5, windowSeconds: 600 }))) {
    return {
      ok: false,
      result: { ok: false, error: "Too many submissions. Please wait a few minutes or call us." },
    };
  }
  const token = formData.get("cf-turnstile-response");
  if (!(await verifyTurnstile(typeof token === "string" ? token : null))) {
    return {
      ok: false,
      result: { ok: false, error: "Please complete the security check and try again." },
    };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { ok: false, result: { ok: false, error: "Invalid form data." } };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      fieldErrors[path] ??= issue.message;
    }
    return {
      ok: false,
      result: { ok: false, error: "Please check the highlighted fields.", fieldErrors },
    };
  }
  return { ok: true, data: parsed.data };
}

async function saveLead(
  kind: LeadKind,
  base: { name: string; company?: string; email?: string; phone?: string; message?: string },
  files: File[],
  detail: (tx: Prisma.TransactionClient, leadId: string) => Promise<unknown>,
): Promise<FormResult> {
  const uploads = await validateUploads(files);
  if (!uploads.ok) return { ok: false, error: uploads.error };

  try {
    const reference = await nextReference(PREFIX[kind]);
    const stored = await Promise.all(
      uploads.files.map(async (f) => ({
        file: f,
        ...(await storeUpload(`leads/${reference}`, f)),
      })),
    );

    const leadId = await db.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          reference,
          type: kind,
          name: base.name,
          company: base.company ?? null,
          // Contact messages may carry only one of the two; stored as "" when absent
          email: base.email?.toLowerCase() ?? "",
          phone: base.phone ?? "",
          message: base.message ?? null,
          consentAt: new Date(),
          uploads: {
            create: stored.map((s) => ({
              kind: kind === "SITE_INSPECTION" ? "INSPECTION_PHOTO" : "DOCUMENT",
              storageKey: s.storageKey,
              url: s.url,
              mimeType: s.file.mime,
              sizeBytes: s.file.bytes.byteLength,
              originalName: s.file.name,
            })),
          },
        },
        select: { id: true },
      });
      await detail(tx, lead.id);
      return lead.id;
    });
    await onLeadCreated(leadId);
    return { ok: true, reference };
  } catch (err) {
    console.error(`[lead:${kind}] failed`, err);
    return { ok: false, error: GENERIC_ERROR };
  }
}

const filesOf = (fd: FormData) => fd.getAll("files").filter((f): f is File => f instanceof File);

export async function submitInspection(formData: FormData): Promise<FormResult> {
  const g = await guard("SITE_INSPECTION", inspectionSchema, formData);
  if (!g.ok) return g.result;
  const d = g.data;
  return saveLead("SITE_INSPECTION", d, filesOf(formData), (tx, leadId) =>
    tx.inspectionRequest.create({
      data: {
        leadId,
        projectAddress: d.projectAddress,
        projectType: d.projectType,
        approxAreaSqm: d.approxAreaSqm ?? null,
        preferredDate: d.preferredDate ? new Date(`${d.preferredDate}T00:00:00Z`) : null,
      },
    }),
  );
}

export async function submitQuote(formData: FormData): Promise<FormResult> {
  const g = await guard("QUOTATION", quoteSchema, formData);
  if (!g.ok) return g.result;
  const d = g.data;

  // Link catalog items by slug (snapshot name kept either way)
  const slugs = d.items.map((i) => i.productSlug).filter((s): s is string => Boolean(s));
  const products = slugs.length
    ? await db.product.findMany({
        where: { slug: { in: slugs } },
        select: { id: true, slug: true, unit: true },
      })
    : [];
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const message = [d.deliveryLocation && `Delivery location: ${d.deliveryLocation}`, d.message]
    .filter(Boolean)
    .join("\n\n");

  return saveLead(
    "QUOTATION",
    { ...d, message: message || undefined },
    filesOf(formData),
    (tx, leadId) =>
      tx.quoteRequestItem.createMany({
        data: d.items.map((i) => {
          const p = i.productSlug ? bySlug.get(i.productSlug) : undefined;
          return {
            leadId,
            productId: p?.id ?? null,
            productName: i.productName,
            colorName: i.colorName ?? null,
            unit: p?.unit ?? null,
            quantity: i.quantity,
            note: i.note ?? null,
          };
        }),
      }),
  );
}

export async function submitDealer(formData: FormData): Promise<FormResult> {
  const g = await guard("DEALER_APPLICATION", dealerSchema, formData);
  if (!g.ok) return g.result;
  const d = g.data;
  // Agent applications: many agents are individuals, so the business name is optional.
  const businessName = d.businessName ?? d.name;
  return saveLead(
    "DEALER_APPLICATION",
    { ...d, company: d.businessName },
    filesOf(formData),
    (tx, leadId) =>
      tx.dealerApplication.create({
        data: {
          leadId,
          businessName,
          businessType: d.businessType,
          businessAddress: d.businessAddress,
          tin: d.tin ?? null,
          yearsInBusiness: d.yearsInBusiness ?? null,
          areasCovered: d.areasCovered ?? null,
          estMonthlyVolume: d.estMonthlyVolume ?? null,
        },
      }),
  );
}

export async function submitContact(formData: FormData): Promise<FormResult> {
  const g = await guard("CONTACT", contactSchema, formData);
  if (!g.ok) return g.result;
  const d = g.data;
  const message = d.subject ? `Subject: ${d.subject}\n\n${d.message}` : d.message;
  return saveLead("CONTACT", { ...d, message }, [], async () => undefined);
}
