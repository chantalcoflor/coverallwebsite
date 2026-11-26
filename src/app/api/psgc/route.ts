import { NextResponse, type NextRequest } from "next/server";

import { getBarangays, getCities, getProvinces, getRegions } from "@/lib/psgc";

/**
 * GET /api/psgc?level=regions
 * GET /api/psgc?level=provinces&region=040000000
 * GET /api/psgc?level=cities&province=042100000   (or &region=130000000 for Metro Manila)
 * GET /api/psgc?level=barangays&city=042117000
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  try {
    switch (q.get("level")) {
      case "regions":
        return json(await getRegions());
      case "provinces":
        return json(await getProvinces(q.get("region") ?? ""));
      case "cities":
        return json(
          await getCities({
            province: q.get("province") ?? undefined,
            region: q.get("region") ?? undefined,
          }),
        );
      case "barangays":
        return json(await getBarangays(q.get("city") ?? ""));
      default:
        return NextResponse.json({ error: "Unknown level" }, { status: 400 });
    }
  } catch (err) {
    console.error("[psgc]", err);
    return NextResponse.json({ error: "Address list unavailable" }, { status: 502 });
  }
}

function json(data: unknown) {
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
