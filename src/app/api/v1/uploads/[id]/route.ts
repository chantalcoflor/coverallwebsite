import { readFile } from "node:fs/promises";
import { join, normalize } from "node:path";

import { get } from "@vercel/blob";
import { NextResponse, type NextRequest } from "next/server";

import { apiError, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

/**
 * GET /api/v1/uploads/<id> — downloads a private upload (proof of payment, site photos,
 * quotation attachments). Scope: uploads:read
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/v1/uploads/[id]">) {
  const auth = await requireApiKey(req, "uploads:read");
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  return handleApi(async () => {
    const upload = await db.upload.findUnique({ where: { id } });
    if (!upload) return apiError(404, "not_found", "Upload not found.");

    const headers = {
      "Content-Type": upload.mimeType,
      "Content-Disposition": `attachment; filename="${upload.originalName.replace(/["\\\r\n]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    };

    if (upload.storageKey.startsWith("local:")) {
      const root = join(process.cwd(), "storage");
      const path = normalize(join(root, upload.storageKey.slice("local:".length)));
      if (!path.startsWith(root)) return apiError(400, "bad_request", "Invalid storage key.");
      const bytes = await readFile(path).catch(() => null);
      if (!bytes) return apiError(404, "not_found", "File missing from local storage.");
      return new NextResponse(new Uint8Array(bytes), { headers });
    }

    const token = env().BLOB_READ_WRITE_TOKEN;
    if (!token) return apiError(503, "unavailable", "File storage is not configured.");
    const blob = await get(upload.storageKey, { access: "private", token });
    if (!blob?.stream) return apiError(404, "not_found", "File missing from storage.");
    return new NextResponse(blob.stream, { headers });
  });
}
