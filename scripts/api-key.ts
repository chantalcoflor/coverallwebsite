/**
 * Manage /api/v1 keys.
 *
 *   npm run api-key -- create "CRM/HRIS" orders:read,orders:write,leads:read,leads:write,uploads:read
 *   npm run api-key -- list
 *   npm run api-key -- revoke cppmi_AbCdE
 *
 * The full key is printed ONCE at creation; only its SHA-256 hash is stored.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";

import { API_SCOPES, generateApiKey } from "../src/lib/api/keys";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url, max: 1 }) });

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === "create") {
    const [name, scopeArg] = args;
    if (!name || !scopeArg) throw new Error('Usage: create "<name>" <scope,scope|*>');
    const scopes = scopeArg.split(",").map((s) => s.trim());
    const unknown = scopes.filter(
      (s) => s !== "*" && !(API_SCOPES as readonly string[]).includes(s),
    );
    if (unknown.length)
      throw new Error(`Unknown scopes: ${unknown.join(", ")}. Valid: ${API_SCOPES.join(", ")}, *`);
    const { key, prefix, hash } = generateApiKey();
    await db.apiKey.create({ data: { name, prefix, keyHash: hash, scopes } });
    console.log(
      `\nCreated "${name}" (${scopes.join(", ")})\n\n  ${key}\n\nStore it now — it cannot be shown again.\n`,
    );
  } else if (cmd === "list") {
    const keys = await db.apiKey.findMany({ orderBy: { createdAt: "asc" } });
    for (const k of keys) {
      console.log(
        `${k.prefix}…  ${k.name.padEnd(20)} ${k.revokedAt ? "REVOKED" : "active "}  last used ${k.lastUsedAt?.toISOString() ?? "never"}  [${k.scopes.join(", ")}]`,
      );
    }
    if (!keys.length) console.log("No API keys yet.");
  } else if (cmd === "revoke") {
    const [prefix] = args;
    if (!prefix) throw new Error("Usage: revoke <prefix>");
    const r = await db.apiKey.updateMany({
      where: { prefix, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    console.log(r.count ? `Revoked ${prefix}…` : `No active key with prefix ${prefix}`);
  } else {
    console.log('Commands: create "<name>" <scopes> | list | revoke <prefix>');
  }
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
