import "server-only";

import { cacheLife, cacheTag } from "next/cache";

/**
 * Philippine Standard Geographic Code lists from the public PSGC API
 * (https://psgc.gitlab.io/api). Cached for a week — the lists change only when PSA
 * publishes an update. `code` is the API's 9-digit code (used in URLs); `code10` is the
 * current 10-digit PSGC stored on orders and matched against delivery zones.
 */
const API = "https://psgc.gitlab.io/api";

export interface PsgcPlace {
  code: string;
  code10: string;
  name: string;
}

interface RawPlace {
  code: string;
  name: string;
  psgc10DigitCode?: string;
}

const CODE = /^\d{9}$/;

async function fetchList(path: string): Promise<PsgcPlace[]> {
  const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`PSGC ${path} → ${res.status}`);
  const rows = (await res.json()) as RawPlace[];
  return rows
    .map((r) => ({
      code: r.code,
      code10: r.psgc10DigitCode ?? `${r.code.slice(0, 2)}0${r.code.slice(2)}`,
      name: r.name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export async function getRegions(): Promise<PsgcPlace[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag("psgc");
  return fetchList("/regions.json");
}

export async function getProvinces(regionCode: string): Promise<PsgcPlace[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag("psgc");
  if (!CODE.test(regionCode)) return [];
  return fetchList(`/regions/${regionCode}/provinces.json`);
}

/** Cities/municipalities of a province, or of a region with no provinces (Metro Manila). */
export async function getCities(parent: {
  province?: string;
  region?: string;
}): Promise<PsgcPlace[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag("psgc");
  if (parent.province && CODE.test(parent.province)) {
    return fetchList(`/provinces/${parent.province}/cities-municipalities.json`);
  }
  if (parent.region && CODE.test(parent.region)) {
    return fetchList(`/regions/${parent.region}/cities-municipalities.json`);
  }
  return [];
}

export async function getBarangays(cityCode: string): Promise<PsgcPlace[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag("psgc");
  if (!CODE.test(cityCode)) return [];
  return fetchList(`/cities-municipalities/${cityCode}/barangays.json`);
}
