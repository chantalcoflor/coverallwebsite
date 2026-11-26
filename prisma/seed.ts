/**
 * Seed: categories, products, variants, factory colors, TDS links, coverage rates,
 * paint-system rules, delivery zones, store settings and the first admin account.
 *
 * Idempotent - safe to re-run; rows are upserted by slug / sku / code / key.
 * Re-running OVERWRITES catalog fields (including prices) with the values in
 * src/data/catalog.ts, so in production it requires SEED_ALLOW_PRODUCTION=true.
 * After go-live, update prices through the admin CSV upload instead.
 *
 * Run: npm run db:seed
 */
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { config } from "dotenv";

import { storeConfig } from "../src/config/store";
import { technicalDataSheets } from "../src/data/technical-data-sheets";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildVariants, productSlug } from "./data/build";
import { categories, colorHex, paintSystems, products } from "../src/data/catalog";

config({ path: [".env.local", ".env"], quiet: true });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set");
if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PRODUCTION !== "true") {
  throw new Error("Refusing to seed production. Set SEED_ALLOW_PRODUCTION=true to override.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const tdsByFile = new Map(technicalDataSheets.map((t) => [t.file, t]));

async function seedCategories(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      create: { slug: c.slug, name: c.name, description: c.description, sortOrder: i },
      update: { name: c.name, description: c.description, sortOrder: i },
    });
    ids.set(c.slug, row.id);
  }
  return ids;
}

async function seedProducts(categoryIds: Map<string, string>): Promise<Map<string, string>> {
  const idsByCode = new Map<string, string>();

  for (const [i, p] of products.entries()) {
    const categoryId = categoryIds.get(p.category);
    if (!categoryId) throw new Error(`Unknown category "${p.category}" for ${p.name}`);

    const tds = p.tds ? tdsByFile.get(p.tds) : undefined;
    if (p.tds && !tds) throw new Error(`TDS "${p.tds}" not registered in technical-data-sheets.ts`);

    const data = {
      code: p.code,
      name: p.name,
      categoryId,
      shortDescription: p.shortDescription,
      unit: p.unit,
      isQuoteOnly: p.price === null,
      hasColorSwatches: p.swatches,
      isFeatured: p.featured ?? false,
      sortOrder: i,
      tdsUrl: p.tds ? `/docs/tds/${p.tds}` : null,
      // Coverage calculator stays hidden unless the data sheet gives a usable rate.
      coverageSqmPerUnit: tds?.coverageSqmPerUnit ?? null,
    };
    const slug = productSlug(p);
    const product = await db.product.upsert({
      where: { slug },
      create: { slug, ...data },
      update: data,
    });
    if (p.code) idsByCode.set(p.code, product.id);

    for (const v of buildVariants(p)) {
      await db.productVariant.upsert({
        where: { sku: v.sku },
        create: { ...v, productId: product.id },
        update: {
          kind: v.kind,
          name: v.name,
          priceCentavos: v.priceCentavos,
          sortOrder: v.sortOrder,
        },
      });
    }

    for (const [ci, name] of (p.colors ?? []).entries()) {
      const hex = colorHex[name];
      if (!hex) throw new Error(`No hex for color "${name}" (${p.code})`);
      await db.productColor.upsert({
        where: { productId_name: { productId: product.id, name } },
        create: { productId: product.id, name, hex, sortOrder: ci },
        update: { hex, sortOrder: ci },
      });
    }
  }
  return idsByCode;
}

async function seedPaintSystems(idsByCode: Map<string, string>): Promise<void> {
  for (const [i, s] of paintSystems.entries()) {
    const id = `ps-${s.surface}`;
    await db.paintSystem.upsert({
      where: { id },
      create: { id, surface: s.surface, title: s.title, description: s.description, sortOrder: i },
      update: { surface: s.surface, title: s.title, description: s.description, sortOrder: i },
    });
    await db.paintSystemStep.deleteMany({ where: { paintSystemId: id } });
    await db.paintSystemStep.createMany({
      data: s.steps.map((step, si) => {
        const productId = idsByCode.get(step.code);
        if (!productId)
          throw new Error(`Paint system "${s.surface}" references unknown ${step.code}`);
        return {
          paintSystemId: id,
          productId,
          role: step.role,
          coats: step.coats ?? null,
          note: step.note ?? null,
          sortOrder: si,
        };
      }),
    });
  }
}

async function seedStore(): Promise<void> {
  for (const [i, z] of storeConfig.deliveryZones.entries()) {
    const data = {
      name: z.name,
      feeCentavos: z.feeCentavos,
      codAllowed: z.codAllowed,
      regionCodes: z.regionCodes,
      provinceCodes: z.provinceCodes,
      sortOrder: i,
    };
    await db.deliveryZone.upsert({
      where: { code: z.code },
      create: { code: z.code, ...data },
      update: data,
    });
  }

  const settings: Record<string, unknown> = {
    vat: storeConfig.vat,
    minimumOrderCentavos: storeConfig.minimumOrderCentavos,
    pickup: storeConfig.pickup,
    bankAccounts: storeConfig.bankAccounts,
    announcement: storeConfig.announcement,
    emailRecipients: (process.env.EMAIL_COMPANY_RECIPIENTS ?? "coverall.incorporated@gmail.com")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
  for (const [key, value] of Object.entries(settings)) {
    // Only create - never overwrite settings an admin has already edited.
    await db.setting.upsert({
      where: { key },
      create: { key, value: JSON.parse(JSON.stringify(value)) },
      update: {},
    });
  }
}

async function seedAdmin(): Promise<string> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email) return "skipped (SEED_ADMIN_EMAIL not set)";
  if (password.length < 12) return "skipped (set SEED_ADMIN_PASSWORD, min 12 chars, in .env.local)";
  const passwordHash = await bcrypt.hash(password, 12);
  await db.user.upsert({
    where: { email },
    create: { email, name: "CPPMI Admin", role: "ADMIN", passwordHash },
    update: { role: "ADMIN", passwordHash },
  });
  return `ready (${email})`;
}

async function main(): Promise<void> {
  const categoryIds = await seedCategories();
  const idsByCode = await seedProducts(categoryIds);
  await seedPaintSystems(idsByCode);
  await seedStore();
  const admin = await seedAdmin();

  const [cats, prods, quote, variants, colors, systems, zones] = await Promise.all([
    db.category.count(),
    db.product.count(),
    db.product.count({ where: { isQuoteOnly: true } }),
    db.productVariant.count(),
    db.productColor.count(),
    db.paintSystem.count(),
    db.deliveryZone.count(),
  ]);
  console.log(
    [
      "Seed complete:",
      `  categories      ${cats}`,
      `  products        ${prods} (${quote} Request a Quote)`,
      `  variants        ${variants}`,
      `  factory colors  ${colors}`,
      `  paint systems   ${systems}`,
      `  delivery zones  ${zones}`,
      `  admin           ${admin}`,
    ].join("\n"),
  );
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
