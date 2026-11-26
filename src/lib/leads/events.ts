import "server-only";

import { db } from "@/lib/db";
import { scheduleEmailQueueRun } from "@/lib/email/dispatch";
import { companyRecipients } from "@/lib/email/provider";
import { enqueueEmail } from "@/lib/email/queue";
import {
  leadAcknowledgementEmail,
  leadCompanyEmail,
  type LeadForEmail,
} from "@/lib/email/templates";

/** Lead hook: notify the team (reply-to = customer) and acknowledge the customer. */
export async function onLeadCreated(leadId: string): Promise<void> {
  try {
    const lead = await db.lead.findUnique({
      where: { id: leadId },
      include: {
        inspection: true,
        dealerApplication: true,
        quoteItems: true,
        _count: { select: { uploads: true } },
      },
    });
    if (!lead) return;

    const details: [string, string][] = [];
    if (lead.inspection) {
      const i = lead.inspection;
      details.push(["Project address", i.projectAddress], ["Type of work", i.projectType]);
      if (i.approxAreaSqm) details.push(["Approx. area", `${i.approxAreaSqm} sqm`]);
      if (i.preferredDate)
        details.push(["Preferred date", i.preferredDate.toISOString().slice(0, 10)]);
    }
    if (lead.quoteItems.length) {
      details.push([
        "Products",
        lead.quoteItems
          .map(
            (q) =>
              `${q.quantity} × ${q.productName}${q.colorName ? ` (${q.colorName})` : ""}${q.note ? ` — ${q.note}` : ""}`,
          )
          .join("\n"),
      ]);
    }
    if (lead.dealerApplication) {
      const d = lead.dealerApplication;
      details.push(
        ["Business", `${d.businessName} (${d.businessType ?? "—"})`],
        ["Business address", d.businessAddress],
      );
      if (d.tin) details.push(["TIN", d.tin]);
      if (d.yearsInBusiness !== null)
        details.push(["Years in business", String(d.yearsInBusiness)]);
      if (d.areasCovered) details.push(["Areas served", d.areasCovered]);
      if (d.estMonthlyVolume) details.push(["Est. monthly volume", d.estMonthlyVolume]);
    }

    const data: LeadForEmail = {
      reference: lead.reference,
      type: lead.type,
      name: lead.name,
      company: lead.company,
      email: lead.email,
      phone: lead.phone,
      message: lead.message,
      details,
      uploadCount: lead._count.uploads,
    };
    await enqueueEmail({
      template: `lead.${lead.type.toLowerCase()}.company`,
      to: companyRecipients(),
      replyTo: lead.email,
      email: leadCompanyEmail(data),
      leadId,
    });
    await enqueueEmail({
      template: `lead.${lead.type.toLowerCase()}.customer`,
      to: lead.email,
      email: leadAcknowledgementEmail(data),
      leadId,
    });
    scheduleEmailQueueRun();
  } catch (err) {
    console.error("[lead-events] onLeadCreated failed", err);
  }
}
