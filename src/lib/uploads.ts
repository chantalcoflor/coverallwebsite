import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { put } from "@vercel/blob";

import { storeConfig } from "@/config/store";
import { env } from "@/lib/env";

export type AllowedMime = (typeof storeConfig.uploads.allowedMimeTypes)[number];

/** Detects the real file type from its first bytes (never trust the browser's type). */
export function sniffMime(bytes: Uint8Array): AllowedMime | null {
  const b = (i: number) => bytes[i] ?? -1;
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "image/png";
  if (
    b(0) === 0x52 &&
    b(1) === 0x49 &&
    b(2) === 0x46 &&
    b(3) === 0x46 &&
    b(8) === 0x57 &&
    b(9) === 0x45 &&
    b(10) === 0x42 &&
    b(11) === 0x50
  )
    return "image/webp";
  if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return "application/pdf";
  return null;
}

export interface ValidatedFile {
  name: string;
  mime: AllowedMime;
  bytes: Uint8Array;
}

/** Validates count, size and type. Returns files or a user-facing error. */
export async function validateUploads(
  files: File[],
): Promise<{ ok: true; files: ValidatedFile[] } | { ok: false; error: string }> {
  const { maxBytes, maxFilesPerForm } = storeConfig.uploads;
  const real = files.filter((f) => f.size > 0);
  if (real.length > maxFilesPerForm) {
    return { ok: false, error: `Attach up to ${maxFilesPerForm} files.` };
  }
  const out: ValidatedFile[] = [];
  for (const f of real) {
    if (f.size > maxBytes) {
      return { ok: false, error: `"${f.name}" is larger than 5 MB.` };
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    const mime = sniffMime(bytes);
    if (!mime) {
      return { ok: false, error: `"${f.name}" must be a JPG, PNG, WebP or PDF file.` };
    }
    out.push({ name: f.name.slice(0, 120), mime, bytes });
  }
  return { ok: true, files: out };
}

const EXT: Record<AllowedMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/**
 * Stores a private upload. Vercel Blob (private access) when BLOB_READ_WRITE_TOKEN is set;
 * otherwise the git-ignored ./storage folder in development. Production without a token
 * throws, so files are never silently lost.
 */
export async function storeUpload(
  folder: string,
  file: ValidatedFile,
): Promise<{ storageKey: string; url: string | null }> {
  const key = `${folder}/${randomUUID()}.${EXT[file.mime]}`;
  const token = env().BLOB_READ_WRITE_TOKEN;
  if (token) {
    const blob = await put(key, Buffer.from(file.bytes), {
      access: "private",
      contentType: file.mime,
      token,
    });
    return { storageKey: blob.pathname, url: null };
  }
  if (env().NODE_ENV === "production") {
    throw new Error("File storage is not configured (BLOB_READ_WRITE_TOKEN).");
  }
  const dir = join(process.cwd(), "storage", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(join(process.cwd(), "storage", key), file.bytes);
  return { storageKey: `local:${key}`, url: null };
}
