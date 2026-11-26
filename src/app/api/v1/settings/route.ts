import { NextResponse, type NextRequest } from "next/server";

import { requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { getStoreSettings } from "@/lib/settings";

/** GET /api/v1/settings — current store settings. Scope: settings:read */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req, "settings:read");
  if (!auth.ok) return auth.response;
  return handleApi(async () => NextResponse.json({ data: await getStoreSettings() }));
}
