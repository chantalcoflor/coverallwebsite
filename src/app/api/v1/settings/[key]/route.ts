import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import type { Prisma } from "@/generated/prisma/client";
import { isSettingKey, SETTING_KEYS, SETTING_SCHEMAS } from "@/lib/admin/schemas";
import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/**
 * PUT /api/v1/settings/{key} — replaces one setting. Keys: bankAccounts,
 * minimumOrderCentavos, pickup, announcement, vat. The body is the new value.
 * Scope: settings:write
 */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/v1/settings/[key]">) {
  const auth = await requireApiKey(req, "settings:write");
  if (!auth.ok) return auth.response;
  const { key } = await ctx.params;
  return handleApi(async () => {
    if (!isSettingKey(key)) {
      return apiError(404, "not_found", `Unknown setting. Use one of: ${SETTING_KEYS.join(", ")}`);
    }
    const parsed = SETTING_SCHEMAS[key].safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid value.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const value = parsed.data as Prisma.InputJsonValue;
    await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
    revalidateTag("settings", { expire: 0 });
    return NextResponse.json({ data: { key, value } });
  });
}
