# Coverall (CPPMI) Website

E-commerce + contractor platform for **Coverall Preventive Products and Maintenance Inc.**
Replaces the WordPress.com site at coverallincorporatedcom.wordpress.com.

> Status: **Stage 1 — scaffold**. Sections are filled in as each stage lands.

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui (Base UI)
· Prisma 7 + PostgreSQL · Auth.js v5 · Zod · react-hook-form · Zustand · Nodemailer · @react-pdf/renderer
· PayMongo · Vitest · Playwright

## Local setup

Requirements: Node.js ≥ 22.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env.local  # then fill in values (AUTH_SECRET: `npx auth secret`)
npm run db:start            # local Postgres via `prisma dev` (no Docker needed)
npm run db:migrate          # apply migrations
npm run dev                 # http://localhost:3000
```

`npm run db:start` prints a `postgres://…localhost:51214/…` TCP URL — put it in `DATABASE_URL`.
Stop it with `npm run db:stop`.

## Scripts

| Script                                  | What it does                            |
| --------------------------------------- | --------------------------------------- |
| `dev` / `build` / `start`               | Next.js                                 |
| `lint` / `typecheck` / `format`         | ESLint, `tsc --noEmit`, Prettier        |
| `test` / `test:e2e`                     | Vitest unit tests / Playwright E2E      |
| `db:start` / `db:stop`                  | Local Prisma Postgres                   |
| `db:migrate` / `db:deploy`              | Migrations (dev / production)           |
| `db:seed` / `db:studio` / `db:generate` | Seed catalog, open Studio, regen client |

## Project layout

```
prisma/              schema.prisma, migrations/, seed.ts
src/app/             routes (App Router)
src/components/ui/   shadcn/ui primitives
src/config/          site.ts (company details), store.ts (VAT, zones, bank, uploads)
src/lib/             db.ts (Prisma client), env.ts (validated env), utils
src/generated/       Prisma Client output (git-ignored, regenerated on install)
tests/               unit test stubs, e2e/
docs/                crm-integration.md
```

## Money

All prices are stored as integer **centavos** (₱1.00 = 100) and always recalculated on the
server from the database.

## Coming in later stages

PayMongo test/live mode, Gmail App Password setup, CRM webhook schema, Vercel deployment and
pointing the domain.
