import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { leadInclude, serializeLead } from "@/lib/crm/serialize";
import { db } from "@/lib/db";

/** GET /api/v1/leads/QUO-20261127-0001 — scope leads:read */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/v1/leads/[reference]">) {
  const auth = await requireApiKey(req, "leads:read");
  if (!auth.ok) return auth.response;
  const { reference } = await ctx.params;
  return handleApi(async () => {
    const lead = await db.lead.findUnique({ where: { reference }, include: leadInclude });
    if (!lead) return apiError(404, "not_found", `Lead ${reference} not found.`);
    return NextResponse.json({ data: serializeLead(lead) });
  });
}

const leadPatch = z
  .object({
    status: z.enum(["NEW", "CONTACTED", "WON", "LOST"]).optional(),
    adminNotes: z.string().max(5000).nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update." });

/** PATCH /api/v1/leads/QUO-20261127-0001 { status?, adminNotes? } — scope leads:write */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/v1/leads/[reference]">) {
  const auth = await requireApiKey(req, "leads:write");
  if (!auth.ok) return auth.response;
  const { reference } = await ctx.params;
  return handleApi(async () => {
    const parsed = leadPatch.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const exists = await db.lead.findUnique({ where: { reference }, select: { id: true } });
    if (!exists) return apiError(404, "not_found", `Lead ${reference} not found.`);
    const lead = await db.lead.update({
      where: { reference },
      data: parsed.data,
      include: leadInclude,
    });
    return NextResponse.json({ data: serializeLead(lead) });
  });
}
