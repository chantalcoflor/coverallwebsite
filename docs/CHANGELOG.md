# Changelog

## Mobile numbers and WhatsApp (2026-11-29)

- Replaced mobile +63 947 576 8450 with **+63 927 028 1522**.
- All mobiles take **calls, texts and WhatsApp**: the contact sidebar (every form page and
  Contact) and the footer list landlines and mobiles separately, each mobile with a WhatsApp link
  (`wa.me`, new helper `src/lib/whatsapp.ts`); the chat window's "talk to us" footer adds
  WhatsApp; the chatbot mentions WhatsApp and recognises "whatsapp", "text", "sms".

## Payment methods: GCash, bank-to-bank transfer, cash on delivery (2026-11-28)

- Checkout now offers exactly **GCash**, **Bank-to-bank transfer** and **Cash on delivery**
  (client decision). COD only for delivery zones that allow it (Cavite, Metro Manila); pick-up
  orders pay first by GCash or bank transfer ("Pay on pick-up" off).
- **GCash = Send Money + screenshot:** new `GCASH` payment method (migration
  `20261128090000_gcash_payment`) and `gcashAccounts` setting (placeholder number until the
  client provides it; editable via `/api/v1/settings/gcashAccounts`). The order page, confirmation
  email and PDF order form show the GCash number, amount and order number; the customer uploads
  the screenshot like a bank-transfer proof, and the team verifies it.
- PayMongo (cards/Maya/QR Ph) stays in the code, switched off (`storeConfig.paymentMethods`).
- Updated wording: home page (payment list, trust bar), FAQ, privacy policy, terms, chatbot,
  checkout icons and a pick-up note. Tests updated (checkout rules, PayMongo kept switchable,
  email subjects, E2E now pays by GCash).

## Home hero: AHU room before / after (2026-11-28)

- The rooftop-duct photo in the home hero is replaced by a **before/after slider** of the AHU
  room at Vista Mall Bataan (client photos `20230516_154125.jpg` and `20230619_071013.jpg`
  from the Bataan site pictures, resized to 1600 px, orientation fixed). Drag the divider or
  use the arrow keys (native range input, labelled for screen readers).
- The corner can is now **COVERALL LX02 Semi-Gloss Latex** (the topcoat used on this job) and
  links to its product page; the caption names it.
- New component `src/components/site/before-after.tsx`; unused `hero-rooftop-ducts-focus.jpg`
  removed (the original duct photo is still used on About / Projects and for link previews).

## Full-site QA, "Message us" assistant, clear email subjects (2026-11-28)

**Site-wide check.** A browser robot visited all 167 pages (every product, category filter and
quote link) on desktop and phone, and clicked through 30 flows: header, phone menu, footer,
home, shop search/filters/sort, product colors and pop-up, coverage calculator, basket drawer
and page, full checkout (validation, back, delivery fee, review, place order), order page (PDF,
proof of payment), all four forms (empty + real submission), FAQ, data sheets, 404, redirects,
sitemap. All pass. Bugs found and fixed:

- **Checkout "Back" did nothing** after a failed "Continue": the field losing focus removed an
  error message, the layout shifted mid-click and the click missed. Step buttons now keep focus.
- **"Cookie settings" footer button did nothing** when no analytics IDs are set (there is no
  banner then). It is now hidden in that case.
- **Local database kept dropping** (`prisma dev` breaks for good after ~30 connections are cut
  without a proper close). Local pool now closes idle connections at once
  (`DATABASE_POOL_MAX=1` only; hosted Postgres unchanged).
- **FAQ answers were outdated** (color picker location; "White and Black cost less").
- **Product cards showed a color count** that didn't match reality — removed ("Choose any color").

**"Message us" assistant.** The floating button now opens a chat window that answers
automatically from CPPMI's own material only — live catalog and per-color prices, the 32
Technical Data Sheets (OCR'd, cleaned and checked: drying time, mixing ratio, pot life,
coverage, thinner, packaging, surface preparation, application), the company profile, delivery
zones and fees, payment, returns, inspection, agent program and office hours. Unknown → "Sorry,
I don't have the answer to that" with email / call / contact-form links. Delivery time always
gets the fixed answer (depends on weather, order quantity and production). No AI service, no
API key, nothing stored. `POST /api/chat` (rate limited). The RP100 sheet's "To Recoat 45 hours"
is left out until the client confirms it (likely 4–5 hours).

**Email subjects.** Every email from a website form now says what it is:
`[Website Order] CPPMI-… — name · ₱total · payment · Delivery/Pick-up`,
`[Website Order] PAID …`, `[Website Order] Proof of payment to verify …`,
`[Inspection Request] INS-… — name · type of work · address`,
`[Quotation Request] QUO-… — name · first item +N more`,
`[Agent Application] AGT-… — name · city`, `[Website Inquiry] MSG-… — name · subject`.
Customers get "Order confirmed — your COVERALL order …" / "We received your … — COVERALL
reference …". Agent applications now use the `AGT-` reference prefix (was `DLR-`).

**Other changes.** Original logo (no white accent) in the footer and email header. Office hours
Monday–Saturday 7:00 AM – 4:00 PM (contact page, chat, structured data). New mobile
+63 947 576 8450. "Projects you could refer a month" removed from the agent form.

## Per-color prices from the updated price list (2026-11-28)

- **Each named color has its own price** (new `ProductColor.priceCentavos`, migration
  `20261128030000_color_prices`). Prices from the main "Selling Price" table:
  - Flat Latex C-LX01: White/Green ₱550, Orange ₱700, Red ₱980.
  - Semi-Gloss / Gloss Latex C-LX02/03: White/Cream/Brown ₱800, Yellow ₱850,
    Green/Ivory/Blue/Rosiana/Red ₱1,000.
  - Roofing Paint C-RP100: Spanish Red/Green/Off White ₱750, Blue ₱820, Black ₱860,
    White/Cream Surprise ₱900, Yellow ₱950, Red ₱1,100.
  - Polyurethane Topcoat C-PU 202F: flat ₱2,200 (was ₱1,800–2,200).
- Colors picked on the color wheel (not on the list) pay the product's highest price.
- Color lists follow the new price list; colors no longer offered are hidden (kept in the
  database for past orders).
- **Checkout charges the color's price on the server**; product cards show "from" the
  lowest color price. The custom color pop-up lists "Our colors" with prices, then the color
  wheel and code/notes.
- Back-office API: `POST /products/{slug}/colors` accepts `priceCentavos`.
- **Deploying:** run `prisma migrate deploy` then `prisma db seed` to load the new prices.
- Where the two sheets disagreed, the main table was used (client decision).

## Agent program replaces the dealer program (2026-11-28)

- **"Become an Agent"** replaces "Become a Dealer" everywhere (footer, FAQ, emails). The page
  moved to `/agents`; `/dealers` redirects there permanently.
- **New home page section** ("Bring us waterproofing projects. Earn on every job.") between
  "Shop by project" and "Hi, we're Coverall": perks, three steps and a "Become an Agent"
  button. All text measured at ≥ 6:1 contrast (body text ≥ 12:1).
- **Agent form** suits individuals: business name optional (the applicant's name is used),
  "You are a…" options, city/town instead of business address, projects per month.
- CRM contract unchanged: still a `DEALER_APPLICATION` lead / `lead.dealer_applied` event;
  field meanings documented in `docs/crm-integration.md`.
- `TODO: client to confirm agent commission terms and perks.`
- Home hero photo cropped to the rooftop ducts; RP100 can moved off the ducts.

## Revert to the navy + teal design (2026-11-27)

- **Palette and home page reverted** to the version before the white + charcoal redesign, at
  the client's request: deep navy "ink", warm ivory/sand neutrals, logo orange for actions
  and teal for links and labels. Emails and the PDF order form match again.
- **Home page:** dark hero with search, project shortcuts and the rooftop duct photo (now
  cropped so the ducts are the focus), best sellers, shop by project, "Hi, we're Coverall"
  with recent work, ordering steps and the orange closing call to action.
- Kept from the redesign: floating navigation, "Message us" button and email-or-phone
  contact rule, tighter spacing, Bricolage Grotesque headings, E2E timeout fix.

## Home redesign, new palette and navigation (2026-11-27)

- **New palette: clean white + charcoal, logo orange as the only accent.** The navy "ink"
  scale is now a neutral charcoal, "sand" a neutral light grey, page background pure white;
  the teal accent is removed (labels and links use orange-700, AA on white). Emails and the
  PDF order form use the same neutrals.
- **Display font:** Bricolage Grotesque for headings (Plus Jakarta Sans for body); serif
  italics removed.
- **Floating glass navigation:** a translucent rounded bar with an orange edge highlight that
  floats over the first section, turns more opaque after scrolling, and keeps search, phone,
  basket and a "Free inspection" button in reach.
- **Home page rebuilt, products first:** search + "Shop all products" next to the best
  sellers with prices; category row; "What are you working on?" project tiles; a charcoal
  "Hi, we're Coverall" band with the rooftop duct photo cropped so the ducts are the focus
  and recent client work; "Ordering is simple"; an orange closing call to action. Family-story
  copy is marked `TODO: client to personalize`.
- **Tighter section spacing** across the site (sections `py-12 sm:py-16`).
- **"Message us" replaces "Chat with us":** the floating button opens the contact form
  (`/contact#message`). The form needs an email **or** a mobile number (at least one) so the
  team can reply; the customer acknowledgement email is sent only when an email is given.
- **Tests:** unit test for the email-or-phone rule (131 passing); E2E allows for a slow first
  product-page load on a cold server (4/4 passing); 21 pages × 2 devices crawl clean, no
  horizontal overflow.

## Stage 9 — Polish, analytics and end-to-end test (2026-11-27)

- **Cookie consent + analytics:** GA4 and Meta Pixel load only after "Accept analytics";
  choice remembered; "Cookie settings" in the footer; page views, `add_to_cart`, `purchase`
  (once per order) and `generate_lead` events. No banner when no IDs are configured.
- **Error page** for the site (`error.tsx`, with retry) and **Organization structured data**
  (JSON-LD) on the home page.
- **Fixed: checkout overflowed on phones** — page grids now use `minmax(0, 1fr)` columns, so
  the step indicator can't widen the form beyond the screen (taps landed on the wrong
  element). Applied to checkout, basket, order, form pages and the shop.
- **Fixed: a quick click right after typing in the shop search could be cancelled** — the
  search box now updates the URL with `history.replaceState` immediately instead of a
  delayed router update.
- **Playwright E2E** (`tests/e2e/checkout.spec.ts`), desktop + Pixel 7: search → color
  required → basket → 4-step pick-up checkout → order confirmation; key pages render and never
  overflow the screen. 4/4 passing.
- README completed: deployment to Vercel, domain, crons, testing and a go-live checklist.

## Stage 8 — Back office through the API (2026-11-27)

The site has no admin login (the CRM/HRIS is the back office), so the admin features are API
endpoints:

- **Catalog:** `GET /api/v1/products`, `GET|PATCH /api/v1/products/{slug}` (visibility,
  availability, featured, quote-only, copy, coverage rate, SDS link, SEO),
  `POST /api/v1/products/{slug}/colors` (add/update/hide factory colors),
  `PATCH /api/v1/variants/{sku}` and bulk `PATCH /api/v1/variants` (all-or-nothing, ≤ 500)
  for prices and availability.
- **Settings:** `GET /api/v1/settings`, `PUT /api/v1/settings/{key}` for bank accounts,
  minimum order, pick-up, announcement bar and VAT — strictly validated.
- **Delivery zones:** `GET /api/v1/delivery-zones`, `PATCH /api/v1/delivery-zones/{code}`.
- **Operations:** `GET /api/v1/ops/outbox` (email/CRM counts and failures) and
  `POST /api/v1/ops/outbox` (re-queue and send).
- Changes revalidate the `catalog`, `settings` and `zones` cache tags immediately.
- The announcement bar now reads the `announcement` setting.
- New scopes: `catalog:read`, `catalog:write`, `settings:read`, `settings:write`, `ops`.
- Tests for all back-office validation (130 tests). Verified live: a price change showed on
  the product page on the next load and was restored; a bad bulk batch changed nothing;
  announcement and zone fee edits applied and restored; unsafe links rejected.

## Stage 7 — CRM integration (2026-11-27)

- **Outgoing webhooks** (`src/lib/crm/outbox.ts`): `CrmAdapter` interface with a generic
  signed-JSON adapter. Events `order.created`, `order.paid`, `order.payment_proof_uploaded`,
  `lead.inspection_requested`, `lead.quote_requested`, `lead.dealer_applied`,
  `lead.contact_received`. Body snapshot stored in `CrmEvent`; `X-CPPMI-Event`,
  `X-CPPMI-Delivery` and `X-CPPMI-Signature` (`t=…,v1=` HMAC-SHA256) headers; atomic claim,
  retries after 1/5/30 minutes; `/api/cron/crm` + Vercel Cron.
- **REST API `/api/v1`** with scoped API keys (SHA-256 hashed, per-key rate limit):
  `GET /orders` (filters, cursor pagination, `updatedSince`), `GET|PATCH /orders/{orderNumber}`,
  `GET /leads`, `GET|PATCH /leads/{reference}`, `GET /uploads/{id}` (private files from Vercel
  Blob or local storage).
- **Order back-office actions** (`src/lib/orders/admin.ts`): status changes validated by
  transition rules (pick-up vs delivery aware), payment confirmation (triggers paid emails +
  `order.paid`), quoted delivery fee (recomputes VAT/total), admin notes; every change on the
  timeline as actor `CRM`; customer status emails ("Ready for pick-up", "Out for delivery", …).
- One JSON schema for orders and leads shared by webhooks and API (`src/lib/crm/serialize.ts`).
- `npm run api-key -- create|list|revoke`.
- `docs/crm-integration.md`: events, signature verification (Node, Python, PHP), retries,
  API reference, status rules and object schemas.
- Tests: signature round-trip/tampering, API key format and scopes, status transitions
  (125 tests). Verified live against a local fake CRM: valid signed events for an order and
  all lead types; API auth (401/403), rules (422), payment confirmation and status emails,
  private file download.

## Stage 6 — Emails and PDF order form (2026-11-27)

- **EmailProvider** (`src/lib/email/provider.ts`): Gmail SMTP via Nodemailer or Resend; in
  development without credentials, emails are saved to `storage/emails/` for preview.
- **Outbox queue** (`EmailLog`): enqueue → send right after the response with `after()`;
  atomic claim (PENDING → SENDING), retries after 1/5/30 minutes, FAILED after 3 attempts,
  stuck-row recovery; attachments regenerated at send time. `/api/cron/emails` (CRON_SECRET)
  - Vercel Cron every 10 minutes for retries.
- **Templates** (`src/lib/email/templates.ts`): order confirmation (customer), new order
  (team), payment received (both), proof uploaded (team), lead notice (team, Reply-To the
  customer) and lead acknowledgement (customer). Branded, table-based HTML + plain text, all
  customer input escaped.
- **PDF order form** (`@react-pdf/renderer`): letterhead with logo, order number and date,
  customer, delivery/pick-up, payment, items, totals, bank details, notes. Attached to order
  emails and downloadable at `/api/orders/<token>/pdf` (button on the order page).
- Order and lead hooks now queue these emails; a hook failure never breaks checkout,
  payments or forms.
- Tests: template escaping and content, retry schedule (118 tests). Verified live: an order
  produced both order emails with the PDF; the three forms produced six lead emails.

## Stage 5 — Payments (2026-11-27)

- **PayMongo Checkout Sessions** (`src/lib/payments/paymongo.ts`): online-payment orders go
  straight to PayMongo after checkout (GCash, Maya, QR Ph, cards, GrabPay, ShopeePay, online
  banking). Line items include the delivery fee (and VAT when prices are exclusive) and must
  equal the order total.
- **Webhook** `POST /api/webhooks/paymongo`: HMAC signature check (`Paymongo-Signature`,
  test/live, 5-minute window), mode check, exactly-once processing via `WebhookEvent` in the
  same transaction as the order update, amount check. A paid event sets payment status and
  status to Paid, stores the PayMongo payment id, method and reference, and adds a timeline
  entry. Mismatched amounts are flagged for verification instead.
- **Order page**: "Pay now" (new Checkout Session) for unpaid online orders; a "confirming your
  payment" note when returning from PayMongo; bank-transfer proof-of-payment upload (private
  storage) that switches the order to "Proof received — verifying".
- Online payment is not offered while a delivery fee is still to be quoted.
- Order lifecycle hooks (`src/lib/orders/events.ts`): `onOrderCreated`, `onOrderPaid`,
  `onPaymentProofUploaded` — wired to emails and the CRM in Stages 6–7.
- Tests: signature parsing/verification (tampering, wrong secret, replay, mode), checkout line
  totals, online-payment availability (113 tests). Webhook verified end to end against the
  running site (bad signature 401, other-mode ignored, paid, duplicate ignored).

## Stage 4 — Basket and checkout (2026-11-27)

- **Basket page** (`/basket`): lines with photo, color swatch and code, quantity steppers,
  remove, subtotal and a sticky summary. Basket lines now carry the product photo.
- **Checkout** (`/checkout`), four steps with a live order summary:
  1. Your details — name, company, email, Philippine mobile (normalized to +639…),
     customer type, TIN.
  2. Delivery or free pick-up — PSGC Region → Province → City → Barangay dropdowns, street,
     ZIP, landmark, receiver and preferred date; the delivery zone and fee show as soon as the
     area is chosen.
  3. Payment — only the methods allowed for the order (COD only in zones that allow it,
     pay-on-pick-up only for pick-up, online payment only when PayMongo is configured).
  4. Review — summary, notes, agreement to the terms.
- **Order placement** (server action): honeypot, rate limit, optional Turnstile, full
  validation, repricing from the database, color checks, PSGC address verification, zone and
  payment-method rules, minimum order, VAT-inclusive totals; creates the order, its items and
  the first status-history entry. Lines the server rejects are shown next to the item.
- **Order page** (`/order/<token>`): status, payment status, next steps per payment method
  (bank details for transfers), items, totals, delivery/pick-up details and a timeline.
- `/api/psgc`: cached address lists; store settings and delivery zones read from the database
  with config fallbacks (`src/lib/settings.ts`).
- Header navigation moved behind a Suspense boundary (needed for pages with unknown URLs).
- Local builds prerender with one worker when `DATABASE_POOL_MAX` is set; idle database
  connections close after 1 s locally.
- Tests: `tests/unit/checkout.test.ts` — phone normalization, zone matching, VAT math, payment
  rules, checkout schema (105 tests total).

## Stage 3 — Storefront (2026-11-27)

### Pages

- **Shop** (`/shop`): search by name or code, category / "buy online vs quote" / data-sheet
  filters, sorting; filters live in the URL so a filtered view can be shared.
- **Product page** (`/shop/[slug]`): product photo with White / Black / Custom swatches under it,
  price per variant, quantity, Add to Basket, coverage calculator (shown when the data sheet
  gives a rate), data-sheet buttons, "part of a recommended system" links, related products,
  JSON-LD for search engines. All product pages are prerendered.
- **Custom color**: factory colors as a swatch grid plus a Photoshop-style picker
  (saturation/brightness square, hue slider, hex field) and a code/notes field. The chosen hex
  travels with the basket line for the team's reference.
- **Paint Systems** (`/paint-systems`), **Technical Data Sheets** (`/technical-data-sheets`,
  one card per sheet), **Services**, **Projects** (clients from the 2026 profile — no invented
  case studies), **About**, **FAQ**, **Contact** (with map), legal pages (privacy, terms,
  delivery & returns — drafts for legal review), 404 page, sitemap and robots.txt.
- Home page gained a "Popular products" section.

### Inquiry forms

- Book inspection (with photo upload), request a quote (multi-product, pre-filled from a
  product page), dealer application, contact. Each saves a `Lead` with a reference number
  (`INS-`, `QUO-`, `DLR-`, `MSG-YYYYMMDD-NNNN`). Email and CRM hand-off arrive in Stages 6–7.
- Protection: honeypot, Postgres-backed rate limit, optional Turnstile, consent checkbox,
  byte-level file-type checks, private file storage.

### Basket

- Zustand basket saved in the browser; the same product in a different color is a separate
  line. Header basket button with count and a basket drawer. Checkout comes in Stage 4.

### Catalog and data sheets

- 20 more technical data sheets found in the client's files (32 total) — cross-checked by code
  and title, registered with notes, and linked to products. HTC covers all five temperature
  ratings, LX01-03 covers the three latex finishes, C40 covers the whole C40 line.
- 5 products added from their data sheets as Request a Quote: 225HB Epoxy Putty, 808ME Marine
  Epoxy Coating, CRB TP Traffic Paint, ETM Epoxy Traffic Marking, FRC Fire Retardant Coating
  (71 products total).
- New `parts` field: two-component products (Part A + Part B) per the data sheets, others
  flagged for client confirmation.
- Code mismatches kept on the price-list code and flagged: 200LV ↔ C-120LV, 220E ↔ C-383,
  IF ↔ C-808IE, CRB 10HB ↔ C-CR10.

### Product photos

- Every can product has a photo made from the client's label artwork wrapped on a rendered
  tinplate can (green single-part; blue Part A + red Part B for two-part products).

### Changed

- **Removed user accounts** (Auth.js, admin seed, auth env vars): the site is a guest
  gateway; accounts will live in the separate CRM/HRIS.
- Pages moved into the `(site)` route group with a shared header, footer, announcement bar,
  mobile menu and Messenger/Viber buttons.
- `npm run db:start` runs `prisma dev` in the foreground; `DATABASE_POOL_MAX` added for the
  local database.

### Tests

- New `tests/unit/storefront.test.ts`: basket lines, shop filters, form validation, upload
  type detection (84 tests total).

## Stage 2 — Catalog and design (2026-11-26)

Catalog loaded from the September 2026 price list (66 products, variants in centavos, 168
factory colors, 12 data sheets, 6 paint systems, delivery zones), brand design system
(orange, ink, ivory; Plus Jakarta Sans + Instrument Serif), logos and home page.

## Stage 1 — Scaffold (2026-11-26)

Next.js 16, TypeScript, Tailwind 4, shadcn/ui, Prisma 7 + PostgreSQL, full schema and first
migration, validated environment, Vitest and Playwright.
