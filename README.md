# Coverall (CPPMI) Website

Online store and inquiry gateway for **Coverall Preventive Products and Maintenance Inc.**
Replaces the WordPress.com site at coverallincorporatedcom.wordpress.com.

> Status: **Stage 8 — back office** complete. Next: Stage 9 (polish, analytics, E2E test).
> See [docs/CHANGELOG.md](docs/CHANGELOG.md) for what each stage added.

The site has **no user accounts**. Customers order and inquire as guests; orders and leads are
handed to CPPMI by email and, later, to the CRM/HRIS application through a signed webhook and
the `/api/v1` API.

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui (Base UI)
· Prisma 7 + PostgreSQL · Zod · react-hook-form · Zustand · Vercel Blob · Nodemailer
· @react-pdf/renderer · PayMongo · Vitest · Playwright

## Local setup

Requirements: Node.js ≥ 22.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env.local  # then fill in values
npm run db:start            # local Postgres via `prisma dev` — keep this terminal open
npm run db:migrate          # apply migrations (second terminal)
npm run db:seed             # load the catalog, data sheets, photos, zones, settings
npm run dev                 # http://localhost:3000
```

`npm run db:start` prints a `postgres://…localhost:51214/…` URL — put it in `DATABASE_URL` and
set `DATABASE_POOL_MAX="1"` in `.env.local` (the embedded dev database prefers one connection).

**If pages show `ConnectionClosed`:** the local `prisma dev` database has wedged (this happens
when a process holding a connection is killed). Stop the `db:start` terminal, start it again,
then restart `npm run dev`. If the browser keeps reloading in dev, stop the dev server, delete
the `.next` folder and start it again. Neither issue affects production. With
`DATABASE_POOL_MAX` set, `npm run build` prerenders with one worker so the local database
isn't overloaded.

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
prisma/                  schema.prisma, migrations/, seed.ts, data/build.ts (slugs, SKUs, variants)
public/brand/            logos (+ light versions for dark backgrounds)
public/docs/tds/         32 technical data sheets (PDF)
public/docs/company/     company profile (PDF)
public/images/products/  product photos (label-wrapped cans, generated — see below)
src/app/(site)/          public pages: home, shop, product, paint systems, services, projects,
                         about, FAQ, contact, book inspection, request quote, dealers, legal
src/app/(site)/_actions/ server actions for the inquiry forms (leads)
src/components/          site chrome, product (card, visual, configurator, color picker),
                         cart (drawer, button), forms (form kit), ui (shadcn primitives)
src/config/              site.ts (company details), store.ts (VAT, zones, bank, uploads), nav.ts
src/data/                catalog.ts (products, prices, colors, part counts),
                         technical-data-sheets.ts (TDS registry + cross-check notes),
                         company-profile.ts
src/lib/                 catalog.ts (cached DB reads), catalog-filter.ts, cart/, forms/schemas.ts,
                         security/request-guard.ts (rate limit, Turnstile), uploads.ts,
                         references.ts (INS-/QUO-/DLR-/MSG- numbers), money.ts, pricing.ts
tests/unit/              catalog, pricing, store config, storefront (cart, filters, forms, uploads)
```

## Catalog data

`src/data/catalog.ts` is the source of truth for products until the CRM takes over. The seed
upserts everything (safe to re-run). Prices are in pesos there and stored as integer
**centavos**; the range rule applies (White/Black = low end, Custom = high end).

- `parts: 2` marks two-component products (Part A + Part B). Ones confirmed by a data sheet are
  commented "TDS shows Part A + Part B cans"; the rest are marked TODO for client confirmation.
- `tds` links a product to a file in `public/docs/tds/`. Every sheet is registered in
  `src/data/technical-data-sheets.ts` with its printed code/title, match status and notes.

## Product photos

Each can product has `public/images/products/<slug>.webp`: the client's flat label artwork
(green = single-part, blue Part A + red Part B = two-part) wrapped onto a rendered tinplate
gallon can, with the product code printed in the label's white panel. Bagged products use the
drawn sack illustration. The seed links an image when the file exists. Photos uploaded later
(any other URL) are never touched by the seed.

To regenerate after adding or changing products (Python 3.11+ with numpy,
opencv-python-headless and Pillow):

```bash
npx tsx scripts/product-images/export-products.ts > scripts/product-images/products.json
python scripts/product-images/make_cans.py
npm run db:seed
```

## Checkout and orders

`/basket` → `/checkout` (4 steps: details, delivery, payment, review) → `/order/<token>`.

- **No prices from the browser are trusted.** The server reprices every line from the database,
  re-checks availability and colors, merges duplicate lines, and computes VAT-inclusive
  totals (`src/lib/checkout/rules.ts`, `src/lib/orders/place-order.ts`).
- **Address:** Region → Province → City/Municipality → Barangay from the PSGC lists
  (`/api/psgc`, cached for a week from psgc.gitlab.io). The server re-verifies the chain and
  stores the 10-digit PSGC codes and names. Metro Manila has no province step.
- **Delivery zones** (`DeliveryZone` table, seeded from `src/config/store.ts`): a province match
  wins over a region match, so Cavite gets the Cavite rate. A zone with no fee (Visayas /
  Mindanao) is "quoted after the order".
- **Payment methods:** online (PayMongo, shown only when configured — Stage 5), bank transfer,
  cash on delivery (zones that allow it), pay on pick-up.
- **Order numbers** `CPPMI-YYYYMMDD-NNNN` (Philippine date, atomic daily counter). The
  confirmation page is reached by an unguessable 32-character link token, not the order id.

## Payments (PayMongo)

Online payment uses PayMongo **Checkout Sessions**: after placing an order the customer is sent
to PayMongo's hosted page (GCash, Maya, cards, QR Ph, online banking — whatever is enabled on
your PayMongo account). The order is marked paid **only by the signed webhook**, never by the
customer returning to the site.

Setup:

1. In the PayMongo dashboard → Developers, copy the **secret** and **public** keys into
   `PAYMONGO_SECRET_KEY` / `PAYMONGO_PUBLIC_KEY`. `sk_test_…` keys = test mode (no real
   money); `sk_live_…` = live. The site detects the mode from the key.
2. Create a webhook pointing to `https://<your-domain>/api/webhooks/paymongo` for the event
   `checkout_session.payment.paid`, and put the returned `whsk_…` secret in
   `PAYMONGO_WEBHOOK_SECRET`. (Create separate webhooks for test and live keys.)
3. "Pay online" appears at checkout only when both the secret key and webhook secret are set.

Safeguards: the webhook verifies the `Paymongo-Signature` HMAC (5-minute replay window),
ignores events from the other mode, records every event once (`WebhookEvent`, unique per event
id) in the same transaction as the order update, and only marks an order paid when the amount
equals the order total — otherwise it flags the order "verifying" for a person to check.
Checkout line items always add up to the order total or no session is created. Orders whose
delivery fee is still to be quoted can't be paid online until the fee is set.

**Bank transfer:** the order page shows the bank details (from the `bankAccounts` setting) and
lets the customer upload a proof of payment (image/PDF ≤ 5 MB, stored privately); the order
then shows "Proof received — verifying".

## Emails and the PDF order form

| When                         | Customer gets                                        | CPPMI team gets                   |
| ---------------------------- | ---------------------------------------------------- | --------------------------------- |
| Order placed                 | Confirmation + PDF order form + payment instructions | New-order notice + PDF            |
| Paid online (webhook)        | Payment received + PDF                               | "PAID" notice                     |
| Bank-transfer proof uploaded | —                                                    | "Verify this proof" notice        |
| Any inquiry form             | Acknowledgement with reference no.                   | Lead notice (Reply-To = customer) |

Emails go into the `EmailLog` outbox first and are sent right after the request (Next.js
`after()`); failures retry after 1, 5 and 30 minutes, then the row is marked FAILED. Each row is
claimed atomically, so nothing is sent twice. Vercel Cron calls `/api/cron/emails` every 10
minutes (`vercel.json`) with `Authorization: Bearer $CRON_SECRET` to send retries.

Team recipients: `EMAIL_COMPANY_RECIPIENTS` (comma-separated).

**Gmail setup (default):** turn on 2-Step Verification for coverall.incorporated@gmail.com,
create an **App Password** (Google Account → Security → App passwords), and put the 16
characters (no spaces) in `SMTP_PASSWORD`. Gmail sends as the signed-in address, so keep
`EMAIL_FROM` on that address. **Resend** instead: set `EMAIL_PROVIDER="resend"`,
`RESEND_API_KEY`, and an `EMAIL_FROM` on a domain verified in Resend.

**Development:** with no email credentials, emails are not sent — each one is saved to
`storage/emails/` as an `.html` file plus its PDF attachment so you can preview them.

**PDF order form:** `/api/orders/<token>/pdf` (linked from the order page) and attached to
order emails — letterhead, customer, delivery or pick-up, items, totals, bank details for
transfers. Amounts read "PHP 1,250.00" (the PDF's built-in font has no peso sign).

## CRM / HRIS integration

Full guide for the CRM developer: **[docs/crm-integration.md](docs/crm-integration.md)**.

- **Webhooks (site → CRM):** `order.created`, `order.paid`, `order.payment_proof_uploaded`
  and the four `lead.*` events are POSTed as JSON to `CRM_WEBHOOK_URL`, signed with
  `X-CPPMI-Signature` (HMAC-SHA256, `CRM_WEBHOOK_SECRET`). Stored in the `CrmEvent` outbox,
  sent right after the request, retried after 1/5/30 minutes (`/api/cron/crm`).
- **REST API (CRM → site):** `/api/v1/orders`, `/api/v1/leads`, `/api/v1/uploads` with
  scoped API keys. The CRM can list and sync orders and leads, change order status (with
  business rules and automatic customer emails), confirm bank-transfer/COD payments, set
  quoted delivery fees and download private files.
- **API keys:** `npm run api-key -- create "CRM/HRIS" orders:read,orders:write,leads:read,leads:write,uploads:read`
  (printed once; only the hash is stored), `npm run api-key -- list`, `npm run api-key -- revoke <prefix>`.

## Back office (no admin login)

The CRM/HRIS is the back office. Besides orders and leads, `/api/v1` manages the store — see
[docs/crm-integration.md](docs/crm-integration.md#back-office-catalog-settings-and-operations):

- **Catalog:** show/hide products, availability, featured, quote-only, copy, coverage rates;
  single or bulk price updates (a new price list in one call); factory colors.
- **Settings:** bank accounts, minimum order, pick-up details, announcement bar, VAT.
- **Delivery zones:** fees ("quoted" = `null`), COD, regions/provinces.
- **Operations:** failed/pending email and CRM events, one-call retry.

Changes appear on the website on the next page load (cache tags are revalidated with no
stale window). Give each tool its own key with only the scopes it needs.

## Inquiry forms

Book inspection, request a quote, dealer application and contact all create a `Lead` with a
reference number. Every form has a honeypot, a per-IP rate limit (5 per 10 minutes, stored
hashed), optional Cloudflare Turnstile (`TURNSTILE_SECRET_KEY` + `NEXT_PUBLIC_TURNSTILE_SITE_KEY`)
and RA 10173 consent. Uploads: JPG/PNG/WebP/PDF, ≤ 5 MB, ≤ 5 files, type checked from the file
bytes; stored privately in Vercel Blob (`BLOB_READ_WRITE_TOKEN`), or in the git-ignored
`storage/` folder in development.

## Money

All prices are stored as integer **centavos** (₱1.00 = 100) and always recalculated on the
server from the database. Prices kept in the browser basket are for display only.

## Coming in later stages

Checkout and PayMongo (test/live), order emails with PDF, the CRM webhook and `/api/v1`,
Vercel deployment and pointing the domain.
