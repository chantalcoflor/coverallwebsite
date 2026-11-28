# COVERALL — CPPMI Website

Online store, inquiry gateway and product assistant for **Coverall Preventive Products and
Maintenance Inc. (CPPMI)** — a family-owned manufacturer of COVERALL industrial paints,
protective coatings and waterproofing products in Naic, Cavite, Philippines (since 2002), and a
waterproofing and coating contractor for buildings, tanks and steel structures.

Replaces the WordPress.com site at coverallincorporatedcom.wordpress.com.

> **Status:** feature-complete and tested; awaiting go-live setup (see the
> [checklist](#go-live-checklist)). What changed and when: [docs/CHANGELOG.md](docs/CHANGELOG.md).

The site has **no user accounts** — customers order and inquire as guests. Orders and leads
reach CPPMI by email and reach the CRM/HRIS through a signed webhook and the `/api/v1` API
([docs/crm-integration.md](docs/crm-integration.md)).

---

## What the website offers

### For customers

- **Shop (71 products, 10 categories)** — latex paints, waterproofing, epoxy primers and
  sealers, topcoats and floor coatings, high-temperature coatings, grouts and bonding, primers
  and enamels, chlorinated rubber, marine coatings, solvents. Search by name or code (e.g.
  `RP100`), filter by category and availability, sort by price or name.
- **Per-color pricing** — White, Black or **Custom color**. Custom opens a pop-up with the
  product's named colors and their prices, a color wheel for any other shade, and a field for a
  color code or notes (e.g. RAL 5015). The product photo previews the chosen color. Colors not
  on the list are made to order at the product's highest color price.
- **Coverage calculator** — "How much do I need?" from the data-sheet coverage rate, area and
  number of coats; one tap sets the quantity.
- **Technical Data Sheets** — 32 PDF sheets, linked from each product and listed on their own
  page.
- **Paint systems** — recommended primer → topcoat systems for concrete roof decks, metal/GI
  roofs, steel structures, floors, water tanks and hot surfaces.
- **Basket and guest checkout** — 4 steps (details, delivery or free plant pick-up, payment,
  review). Philippine address picker (Region → Province → City → Barangay), delivery fee by
  zone, VAT-inclusive totals.
- **Payment** — **GCash** (Send Money to CPPMI's number, then upload the screenshot),
  **bank-to-bank transfer** (upload the proof) and **cash on delivery** (Cavite, Metro Manila).
  Pick-up orders pay first by GCash or bank transfer. Card/Maya checkout via PayMongo is built
  in but switched off.
- **Order page** — status, payment instructions, proof upload and a downloadable **PDF order
  form**; confirmation and updates by email.
- **Forms** — free **site inspection** booking (with photos), **quotation** request (multiple
  products, drawings/BOQ), **Become an Agent** application and a **contact** form.
- **"Message us" assistant** — a chat window that answers instantly from CPPMI's own
  material only: product prices and colors, data-sheet details (drying time, mixing ratio, pot
  life, coverage, thinner, packaging, surface preparation, application), recommended systems,
  delivery areas and fees, payment, returns, inspections, the agent program, company profile,
  contacts and office hours. If it doesn't know, it says so and offers email / call / message.
  Delivery-time questions get the standard answer (depends on weather, order quantity and
  production). No AI service and nothing stored.
- **Home page** — search-first hero with a **before/after slider** of a real job (AHU room at
  Vista Mall Bataan), best sellers, shop by project, the agent program, the family story and
  ordering steps.
- **Company pages** — about (story, mission, vision, company profile PDF), services, projects
  and clients, FAQ, contact (map, landlines, mobiles, email, hours), legal pages (privacy, terms
  of sale, delivery and returns).

### Agent Program

"Become an Agent" (home page section + `/agents`): people refer waterproofing projects; CPPMI
inspects, quotes and does the work; the agent earns a commission. Free to join. (Old `/dealers`
links redirect here.)

### For the CPPMI team

- **Clear emails for every submission**, replying straight to the customer (Reply-To):

  | Form / event        | Team subject                                                                 |
  | ------------------- | ---------------------------------------------------------------------------- |
  | Order placed        | `[Website Order] CPPMI-… — name · ₱total · payment · Delivery/Pick-up` + PDF |
  | Paid online         | `[Website Order] PAID CPPMI-… — name · ₱total`                               |
  | Bank proof uploaded | `[Website Order] Proof of payment to verify — CPPMI-… · name · ₱total`       |
  | Site inspection     | `[Inspection Request] INS-… — name · type of work · address`                 |
  | Quotation           | `[Quotation Request] QUO-… — name · first item +N more`                      |
  | Agent application   | `[Agent Application] AGT-… — name · city`                                    |
  | Contact form        | `[Website Inquiry] MSG-… — name · subject`                                   |

  Customers receive "Order confirmed — your COVERALL order …" or "We received your … —
  COVERALL reference …".

- **CRM / HRIS back office** through `/api/v1` — orders, leads, payments, statuses (with
  automatic customer emails), catalog and prices, delivery zones, settings, retries.

### Company details shown on the site

CPPMI Bldg 1, Coverall Compound, Brgy. Calubcob, Naic, Cavite 4100 · Landlines (02) 8664-8860,
(02) 8475-4440 · Mobiles (call, text or WhatsApp) +63 917 362 4701, +63 916 679 4418,
+63 927 028 1522 ·
coverall.incorporated@gmail.com · Monday to Saturday, 7:00 AM – 4:00 PM. Single source:
`src/config/site.ts`.

---

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui
(Base UI) · Prisma 7 + PostgreSQL · Zod · react-hook-form · Zustand · Vercel Blob · Nodemailer
· @react-pdf/renderer · PayMongo · Vitest · Playwright

## Local setup

Requirements: Node.js ≥ 22.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env.local  # then fill in values
npm run db:start            # local Postgres via `prisma dev` — keep this terminal open
npm run db:migrate          # apply migrations (second terminal)
npm run db:seed             # load the catalog, color prices, data sheets, photos, zones, settings
npm run dev                 # http://localhost:3000
```

`npm run db:start` prints a `postgres://…localhost:51214/…` URL — put it in `DATABASE_URL` and
set `DATABASE_POOL_MAX="1"` in `.env.local`. With that setting the app uses one connection and
closes it as soon as it is idle: the embedded `prisma dev` database breaks for good after ~30
connections are cut without a proper close.

**If pages show `ConnectionClosed` / "Connection terminated":** stop the `db:start` terminal,
start it again, then restart `npm run dev`. If the browser keeps reloading in dev, stop the dev
server, delete `.next` and start again. Neither affects production. With `DATABASE_POOL_MAX`
set, `npm run build` prerenders with one worker.

## Scripts

| Script                                  | What it does                            |
| --------------------------------------- | --------------------------------------- |
| `dev` / `build` / `start`               | Next.js                                 |
| `lint` / `typecheck` / `format`         | ESLint, `tsc --noEmit`, Prettier        |
| `test` / `test:e2e`                     | Vitest unit tests / Playwright E2E      |
| `db:start` / `db:stop`                  | Local Prisma Postgres                   |
| `db:migrate` / `db:deploy`              | Migrations (dev / production)           |
| `db:seed` / `db:studio` / `db:generate` | Seed catalog, open Studio, regen client |
| `api-key -- create\|list\|revoke`       | Manage `/api/v1` keys                   |

## Project layout

```
prisma/                  schema.prisma, migrations/, seed.ts, data/build.ts (slugs, SKUs, variants, color prices)
public/brand/            logos (original + light versions)
public/docs/tds/         32 technical data sheets (PDF)
public/docs/company/     company profile (PDF)
public/images/           hero photo, products/ (label-wrapped can photos, generated)
src/app/(site)/          public pages: home, shop, product, paint systems, services, projects,
                         about, FAQ, contact, book inspection, request quote, agents, basket,
                         checkout, order, legal
src/app/(site)/_actions/ server actions for the inquiry forms (leads)
src/app/api/             chat (assistant), psgc (addresses), orders/[token]/pdf, webhooks/paymongo,
                         cron (emails, CRM), v1 (back-office API)
src/components/          site chrome (header, footer, "Message us" chat), product (card, visual,
                         configurator, color picker), cart, forms (form kit), ui (shadcn primitives)
src/config/              site.ts (company details, hours), store.ts (VAT, zones, bank, uploads), nav.ts
src/data/                catalog.ts (products, prices, colors, per-color prices, paint systems),
                         technical-data-sheets.ts (TDS registry + cross-check notes),
                         tds-facts.ts (data-sheet facts for the assistant), company-profile.ts
src/lib/                 catalog.ts (cached DB reads), chat/ (assistant engine + knowledge),
                         checkout/, orders/, payments/, email/ (templates, outbox), crm/, pdf/,
                         forms/schemas.ts, security/request-guard.ts (rate limit, Turnstile),
                         references.ts (INS-/QUO-/AGT-/MSG- numbers), money.ts, pricing.ts
tests/unit/              catalog vs price list, chat, checkout, emails, payments, CRM, admin API,
                         storefront
tests/e2e/               Playwright purchase flow + page checks
```

## Catalog and prices

`src/data/catalog.ts` is the source of truth until the CRM takes over; the seed upserts
everything (safe to re-run). Prices are pesos there and stored as integer **centavos**.

- **Swatch products** get White, Black and Custom Color variants. `price: [low, high]` sets the
  defaults (White/Black = low, Custom = high); `colorPrices` overrides per color — `White` and
  `Black` set those variants, a named color gets its own price (`ProductColor.priceCentavos`),
  and any color not on the list pays the Custom (highest) price. Checkout always re-prices each
  line on the server, including the named color's price.
- Colors dropped from the price list are hidden (`isActive: false`), not deleted.
- `parts: 2` marks two-component products (Part A + Part B). `tds` links a product to a file in
  `public/docs/tds/`; every sheet is registered in `src/data/technical-data-sheets.ts`.
- Current list: Nov 2026 price list ("Selling Price" main table). Unit tests check every product
  and every listed color price against an independent transcription.

## The "Message us" assistant

`src/lib/chat/engine.ts` (pure, unit-tested) + `src/lib/chat/knowledge.ts` (builds the
knowledge from the live database, settings and company files) + `POST /api/chat` (rate limited,
40 questions / 10 min per IP). It recognises product codes however they are typed (`rp100`,
`RP 100`, `C-RP100`), product names, Filipino price words (`magkano`, `presyo`), and topics
(delivery, payment, returns, inspection, agent program, hours…). Data-sheet facts come from
`src/data/tds-facts.ts`, produced by OCR of the PDFs and cleaned; values are as printed on the
sheets. Edit that file to correct or add a fact.

## Product photos

Each can product has `public/images/products/<slug>.webp`: the client's label artwork (green =
single-part, blue Part A + red Part B = two-part) wrapped onto a rendered gallon can. Bagged
products use a drawn sack. To regenerate (Python 3.11+ with numpy, opencv-python-headless,
Pillow):

```bash
npx tsx scripts/product-images/export-products.ts > scripts/product-images/products.json
python scripts/product-images/make_cans.py
npm run db:seed
```

## Checkout and orders

`/basket` → `/checkout` (details, delivery, payment, review) → `/order/<token>`.

- **Nothing priced in the browser is trusted** — the server reprices every line, re-checks
  availability and colors, merges duplicates and computes VAT-inclusive totals
  (`src/lib/checkout/rules.ts`, `src/lib/orders/place-order.ts`).
- **Address:** PSGC lists via `/api/psgc` (cached a week); the server re-verifies the chain.
- **Delivery zones** (`DeliveryZone`, seeded from `src/config/store.ts`): province match beats
  region match; a zone with no fee (Visayas / Mindanao) is quoted after the order.
- **Order numbers** `CPPMI-YYYYMMDD-NNNN`; the order page uses an unguessable 32-character token.

## Payments

Checkout offers **GCash**, **bank-to-bank transfer** and **cash on delivery**
(`storeConfig.paymentMethods`, `OFFERED_PAYMENT_METHODS` in `src/lib/checkout/rules.ts`).

- **GCash / bank transfer:** the order page, confirmation email and PDF show the GCash number
  (`gcashAccounts` setting) or bank accounts (`bankAccounts`), the amount and the order number to
  use as the reference. The customer uploads the screenshot / proof (image or PDF ≤ 5 MB, stored
  privately); the order shows "Proof received — verifying" and the team gets
  "[Website Order] Proof of payment to verify". The team (or CRM) then marks it paid.
- **Cash on delivery:** delivery zones with COD allowed and a fixed fee (Cavite, Metro Manila).
- **Pick-up:** paid first by GCash or bank transfer (`pickup.payOnPickupAllowed` is off).
- Both GCash and bank details are editable through `PUT /api/v1/settings/{gcashAccounts|bankAccounts}`.

### PayMongo (built in, switched off)

To offer card/Maya/QR Ph checkout later, add `"PAYMONGO"` to `storeConfig.paymentMethods` and set
the keys below. PayMongo **Checkout Sessions**; the order is marked paid **only by the signed webhook**.

1. Copy the secret and public keys into `PAYMONGO_SECRET_KEY` / `PAYMONGO_PUBLIC_KEY`
   (`sk_test_…` = test mode, `sk_live_…` = live).
2. Create a webhook to `https://<domain>/api/webhooks/paymongo` for
   `checkout_session.payment.paid`; put the `whsk_…` secret in `PAYMONGO_WEBHOOK_SECRET`.
3. "Pay online" appears only when both are set.

The webhook verifies the HMAC signature (5-minute window), records each event once, and marks
an order paid only when the amount equals the total (otherwise "verifying").

## Emails and the PDF order form

Emails go into the `EmailLog` outbox, are sent right after the request (`after()`), and retry
after 1, 5 and 30 minutes (Vercel Cron → `/api/cron/emails` with `CRON_SECRET`). Team
recipients: `EMAIL_COMPANY_RECIPIENTS`. Subjects: see [For the CPPMI team](#for-the-cppmi-team).

- **Gmail (default):** 2-Step Verification on coverall.incorporated@gmail.com → create an
  **App Password** → put the 16 characters (no spaces) in `SMTP_PASSWORD`. Keep `EMAIL_FROM` on
  that address. Antivirus "mail shields" that inspect outgoing mail (e.g. AVG) can block Gmail
  on a local PC — hosting is not affected.
- **Resend:** `EMAIL_PROVIDER="resend"`, `RESEND_API_KEY`, `EMAIL_FROM` on a verified domain.
- **Development:** with no credentials, emails are saved to `storage/emails/` as `.html` (+ PDF)
  for preview.

**PDF order form:** `/api/orders/<token>/pdf` — letterhead, customer, delivery (address,
landmark, receiver) or pick-up, items with colors, totals, bank details.

## CRM / HRIS integration

Full guide: **[docs/crm-integration.md](docs/crm-integration.md)**.

- **Webhooks (site → CRM):** `order.created`, `order.paid`, `order.payment_proof_uploaded` and
  `lead.*` events, signed `X-CPPMI-Signature` (HMAC-SHA256), retried via `/api/cron/crm`.
  Agent applications arrive as `DEALER_APPLICATION` leads (`lead.dealer_applied`, `AGT-` refs).
- **REST API (CRM → site):** orders, leads, uploads, catalog (prices, per-color prices,
  availability), settings, delivery zones, operations — with scoped API keys
  (`npm run api-key -- create "CRM/HRIS" orders:read,orders:write,…`).

## Analytics and cookies

GA4 (`NEXT_PUBLIC_GA4_ID`) and Meta Pixel (`NEXT_PUBLIC_META_PIXEL_ID`) load only after
"Accept analytics" (RA 10173). With no IDs set there is no banner and no "Cookie settings" link.

## Inquiry forms

Inspection, quotation, agent and contact forms create a `Lead` with a reference number, a
honeypot, a per-IP rate limit, optional Cloudflare Turnstile and RA 10173 consent. Uploads:
JPG/PNG/WebP/PDF, ≤ 5 MB, ≤ 5 files, type-checked from the bytes; Vercel Blob in production,
`storage/` in development.

## Testing

```bash
npm run test         # 152 Vitest unit tests: catalog vs price list (incl. every color price),
                     # pricing, checkout rules, payments, emails and subjects, chat assistant,
                     # data-sheet facts, CRM signatures, API keys, status rules, validation
npm run test:e2e     # Playwright: builds, starts on :3100, runs the purchase flow and page
                     # checks on desktop Chrome and a Pixel 7
```

The E2E test places a real order (`e2e.test@example.com`) — development or staging only.
A full-site browser check (167 pages, 30 click-through flows on desktop and phone) was run on
2026-11-28; see the changelog.

## Deploying to Vercel

1. **Database:** hosted Postgres (Neon, Supabase or Vercel Postgres); pooled URL in
   `DATABASE_URL`; leave `DATABASE_POOL_MAX` empty.
2. **Import the repo** in Vercel; add every variable from `.env.example`; set
   `NEXT_PUBLIC_SITE_URL` to the final address.
3. **Migrate and seed once:** `npx prisma migrate deploy`, then
   `SEED_ALLOW_PRODUCTION=true npm run db:seed` (re-running overwrites catalog prices — after
   go-live change prices through the API).
4. **Storage:** Vercel Blob → `BLOB_READ_WRITE_TOKEN`.
5. **Crons** (`vercel.json`) need `CRON_SECRET`; the 10-minute retry schedule needs Vercel Pro.
6. **Domain:** add it in Vercel and create the DNS records it shows; HTTPS is automatic.
7. **PayMongo webhook:** `https://<domain>/api/webhooks/paymongo`.

## Go-live checklist

Search the code for `TODO` for the full list.

- [ ] **GCash number and account name** (`PUT /api/v1/settings/gcashAccounts`, or
      `src/config/store.ts` before seeding). Placeholders now.
- [ ] **Bank accounts** — real details (`PUT /api/v1/settings/bankAccounts`). Placeholders now.
- [ ] **Email sending** — Gmail App Password in the hosting settings; place a test order.
- [ ] **Delivery fees** — confirm Cavite ₱500, Metro Manila ₱1,500, Rest of Luzon ₱3,000,
      Visayas/Mindanao quoted.
- [ ] **Agent Program** — commission terms and perks (placeholders on the home page and `/agents`).
- [ ] **Data sheets** — RP100 "To Recoat 45 hours" (likely 4–5 hours; left out of the assistant);
      code mismatches 200LV/C-120LV, 220E/C-383, IF/C-808IE, CRB 10HB/C-CR10; coverage rates for
      the newer sheets (the calculator stays hidden until set).
- [ ] **Color swatches** — check on-screen shades (e.g. Cream, Rosiana) against color cards;
      confirm whether Black is sold for Flat/Semi-Gloss/Gloss Latex (no Black price on the list).
- [ ] **Family story** on the home page ("Hi, we're Coverall") in the family's own words.
- [ ] **Legal pages** (privacy, terms, delivery & returns) — drafts for review.
- [ ] **Cloudflare Turnstile** keys; **GA4 / Meta Pixel** IDs (optional).
- [ ] **API key** for the CRM/HRIS.
