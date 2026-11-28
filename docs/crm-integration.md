# CRM / HRIS integration guide

The website is the customer-facing gateway; the CRM/HRIS is the back office. They connect two
ways:

| Direction         | What                                           | Use it for                                                                                           |
| ----------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Website → CRM** | Signed JSON **webhooks** (`X-CPPMI-Signature`) | Real-time notice of new orders, payments and leads                                                   |
| **CRM → Website** | **REST API** `/api/v1` with API keys           | Reading orders/leads, updating status, confirming payments, setting delivery fees, downloading files |

API version: **`2026-11-27`** (sent in every webhook as `apiVersion`). Money is always an
**integer number of centavos** (₱1.00 = `100`). Timestamps are ISO 8601 UTC.

---

## 1. Webhooks (website → CRM)

### Setup

In the website's environment:

```env
CRM_PROVIDER="generic"
CRM_WEBHOOK_URL="https://crm.example.com/hooks/cppmi"
CRM_WEBHOOK_SECRET="<long random string shared with the CRM>"
```

If `CRM_WEBHOOK_URL`/`CRM_WEBHOOK_SECRET` are empty, no webhooks are queued (the API still
works).

### Events

| `event`                        | When                                                                       | `data`               |
| ------------------------------ | -------------------------------------------------------------------------- | -------------------- |
| `order.created`                | Customer places an order                                                   | `{ "order": Order }` |
| `order.paid`                   | Online payment confirmed by PayMongo, or payment confirmed through the API | `{ "order": Order }` |
| `order.payment_proof_uploaded` | Customer uploads a bank-transfer proof                                     | `{ "order": Order }` |
| `lead.inspection_requested`    | "Book free inspection" form                                                | `{ "lead": Lead }`   |
| `lead.quote_requested`         | "Request a quote" form                                                     | `{ "lead": Lead }`   |
| `lead.dealer_applied`          | "Become an Agent" form (/agents; formerly the dealer form)                 | `{ "lead": Lead }`   |
| `lead.contact_received`        | Contact form                                                               | `{ "lead": Lead }`   |

Status changes made **through the API** are not echoed back as webhooks (the CRM already
knows), except that confirming a payment emits `order.paid`.

### Request

```http
POST {CRM_WEBHOOK_URL}
Content-Type: application/json
User-Agent: CPPMI-Webhooks/1
X-CPPMI-Event: order.created
X-CPPMI-Delivery: cmwy5…            ← unique per event; same value on retries
X-CPPMI-Signature: t=1795700000,v1=5f2c…e91

{
  "id": "cmwy5…",                    ← same as X-CPPMI-Delivery
  "event": "order.created",
  "apiVersion": "2026-11-27",
  "occurredAt": "2026-11-27T02:07:02.359Z",
  "data": { "order": { … } }
}
```

The body is a snapshot taken when the event happened; retries send the same body.

### Verifying the signature

`v1` = hex **HMAC-SHA256** of `"<t>.<raw request body>"` using `CRM_WEBHOOK_SECRET`.
Verify against the **raw bytes** (before JSON parsing), compare in constant time, and reject
timestamps more than 5 minutes old.

**Node.js**

```js
import { createHmac, timingSafeEqual } from "node:crypto";

function verify(rawBody, header, secret) {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=")));
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest();
  const given = Buffer.from(parts.v1 ?? "", "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
```

**Python**

```python
import hmac, hashlib, time

def verify(raw_body: bytes, header: str, secret: str) -> bool:
    parts = dict(p.split("=", 1) for p in header.split(","))
    if abs(time.time() - int(parts["t"])) > 300:
        return False
    expected = hmac.new(secret.encode(), f"{parts['t']}.".encode() + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, parts.get("v1", ""))
```

**PHP**

```php
function verify(string $rawBody, string $header, string $secret): bool {
    parse_str(str_replace(',', '&', $header), $p);
    if (abs(time() - (int)$p['t']) > 300) return false;
    $expected = hash_hmac('sha256', $p['t'] . '.' . $rawBody, $secret);
    return hash_equals($expected, $p['v1'] ?? '');
}
```

### Responding, retries and duplicates

- Reply **2xx** within 15 seconds once you've stored the event. Do slow work afterwards.
- Anything else (or a timeout) is retried after **1, 5 and 30 minutes**; after 3 failed
  attempts the event is marked FAILED in the website's `CrmEvent` table.
- Delivery is **at-least-once**: deduplicate on `id` / `X-CPPMI-Delivery`.
- Events are sent in order of creation but may arrive out of order after retries — use the
  object's `updatedAt` or fetch the latest state from the API when it matters.

---

## 2. REST API (CRM → website)

Base URL: `https://<site-domain>/api/v1`

### Authentication

```http
Authorization: Bearer cppmi_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

Create keys on the server (the full key is printed **once**; only a SHA-256 hash is stored):

```bash
npm run api-key -- create "CRM/HRIS" orders:read,orders:write,leads:read,leads:write,uploads:read
npm run api-key -- list
npm run api-key -- revoke cppmi_AbCdE
```

| Scope            | Allows                                                                                               |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `orders:read`    | `GET /orders`, `GET /orders/{orderNumber}`                                                           |
| `orders:write`   | `PATCH /orders/{orderNumber}`                                                                        |
| `leads:read`     | `GET /leads`, `GET /leads/{reference}`                                                               |
| `leads:write`    | `PATCH /leads/{reference}`                                                                           |
| `uploads:read`   | `GET /uploads/{id}` (proofs of payment, site photos, attachments)                                    |
| `catalog:read`   | `GET /products`, `GET /products/{slug}`                                                              |
| `catalog:write`  | `PATCH /products/{slug}`, `POST /products/{slug}/colors`, `PATCH /variants`, `PATCH /variants/{sku}` |
| `settings:read`  | `GET /settings`, `GET /delivery-zones`                                                               |
| `settings:write` | `PUT /settings/{key}`, `PATCH /delivery-zones/{code}`                                                |
| `ops`            | `GET /ops/outbox`, `POST /ops/outbox`                                                                |
| `*`              | Everything                                                                                           |

Each key is limited to **600 requests per minute**.

### Errors

```json
{
  "error": { "code": "invalid_transition", "message": "Pick-up orders can't go out for delivery." }
}
```

| HTTP | `code`                           | Meaning                                              |
| ---- | -------------------------------- | ---------------------------------------------------- |
| 400  | `bad_request`                    | Malformed query or body (`details` lists the fields) |
| 401  | `unauthorized`                   | Missing, malformed, unknown or revoked key           |
| 403  | `forbidden`                      | Key lacks the scope                                  |
| 404  | `not_found`                      | No such order / lead / upload                        |
| 409  | `conflict`                       | e.g. order already paid                              |
| 422  | `invalid` / `invalid_transition` | Change not allowed by the business rules             |
| 429  | `rate_limited`                   | Slow down                                            |

### Listing and pagination

`GET /orders` and `GET /leads` return newest first:

```json
{ "data": [ … ], "nextCursor": "cmwy5…" }
```

Query parameters: `limit` (1–100, default 50), `cursor` (the previous `nextCursor`),
`updatedSince` (ISO date — ideal for periodic sync).

- `/orders`: `status=PAID,CONFIRMED` · `paymentStatus=AWAITING_VERIFICATION`
- `/leads`: `type=QUOTATION,SITE_INSPECTION` · `status=NEW`

```bash
curl -H "Authorization: Bearer $KEY" \
  "https://<site>/api/v1/orders?paymentStatus=AWAITING_VERIFICATION&limit=20"
```

### Updating an order — `PATCH /orders/{orderNumber}`

```json
{
  "status": "READY_FOR_PICKUP",
  "paymentStatus": "PAID",
  "deliveryFeeCentavos": 150000,
  "adminNotes": "Customer prefers morning delivery",
  "note": "Please bring a valid ID",
  "notifyCustomer": true
}
```

All fields are optional (send at least one besides `note`/`notifyCustomer`). The response is
the updated `Order`. Every change is added to the order timeline as actor `CRM`.

- **`paymentStatus: "PAID"`** confirms a bank transfer, COD or pay-on-pick-up payment. A
  `PENDING_PAYMENT` order becomes `PAID`; the customer and team get "payment received"
  emails and an `order.paid` webhook is sent. Also `REFUNDED` and `FAILED`.
- **`deliveryFeeCentavos`** sets a fee for orders in "quoted" zones (Visayas/Mindanao).
  VAT and total are recalculated; the customer is emailed the new total with a payment link.
  Not allowed on pick-up or already-paid orders.
- **`status`** follows these rules (anything else → 422):

| From                    | Allowed next                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `PENDING_PAYMENT`       | `PAID`, `CONFIRMED`, `CANCELLED`                                                           |
| `PAID`                  | `CONFIRMED`, `PROCESSING`, `READY_FOR_PICKUP`, `OUT_FOR_DELIVERY`, `CANCELLED`, `REFUNDED` |
| `CONFIRMED`             | `PROCESSING`, `READY_FOR_PICKUP`, `OUT_FOR_DELIVERY`, `COMPLETED`, `CANCELLED`             |
| `PROCESSING`            | `READY_FOR_PICKUP`, `OUT_FOR_DELIVERY`, `CANCELLED`                                        |
| `READY_FOR_PICKUP`      | `COMPLETED`, `CANCELLED`                                                                   |
| `OUT_FOR_DELIVERY`      | `COMPLETED`, `CONFIRMED` (failed attempt)                                                  |
| `COMPLETED`             | `REFUNDED`                                                                                 |
| `CANCELLED`, `REFUNDED` | —                                                                                          |

Pick-up orders can't be `OUT_FOR_DELIVERY`; delivery orders can't be `READY_FOR_PICKUP`.
With `notifyCustomer` (default `true`) the customer is emailed for `CONFIRMED`,
`PROCESSING`, `READY_FOR_PICKUP`, `OUT_FOR_DELIVERY`, `COMPLETED`, `CANCELLED` and
`REFUNDED`; `note` is included in that email.

### Updating a lead — `PATCH /leads/{reference}`

```json
{ "status": "CONTACTED", "adminNotes": "Site visit booked for Dec 3" }
```

Statuses: `NEW`, `CONTACTED`, `WON`, `LOST`.

### Downloading files — `GET /uploads/{id}`

Upload ids are listed in each order's and lead's `uploads[]` (with a ready-made
`downloadUrl`). Returns the file with its content type as an attachment. Files are private —
the URL only works with an API key.

---

### Back office: catalog, settings and operations

The website has no admin login — these endpoints let the CRM/HRIS (or a small internal tool)
manage the store. Changes show on the website on the next page load.

**Catalog**

| Endpoint                                   | Body                                                                                                                                                         | Notes                                                                                                                              |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GET /products?category=latex&active=true` | —                                                                                                                                                            | Every product with `variants[]` (sku, kind, price) and `colors[]`                                                                  |
| `PATCH /products/{slug}`                   | `{ name?, shortDescription?, description?, isActive?, isAvailable?, isFeatured?, isQuoteOnly?, coverageSqmPerUnit?, sdsUrl?, metaTitle?, metaDescription? }` | `isActive:false` hides a product; `isAvailable:false` shows it as unavailable; `coverageSqmPerUnit:null` hides the calculator      |
| `PATCH /variants/{sku}`                    | `{ priceCentavos?, dealerPriceCentavos?, isAvailable? }`                                                                                                     | `priceCentavos:null` makes it "Request a Quote"                                                                                    |
| `PATCH /variants`                          | `[{ "sku": "C-RP100-WHT", "priceCentavos": 78000 }, …]`                                                                                                      | Bulk (≤ 500), all-or-nothing — an unknown sku rejects the batch. Use it for a new price list                                       |
| `POST /products/{slug}/colors`             | `{ name, hex, priceCentavos?, isActive?, sortOrder? }`                                                                                                       | Adds or updates a factory color (`isActive:false` hides it). `priceCentavos` = that color's own price; `null` → Custom Color price |

SKUs follow `<code without spaces>-<WHT|BLK|CUS|STD>`, e.g. `C-RP100-WHT`, `C-PU202F-CUS`,
`C-EP46-STD`. Remember the range rule: White/Black carry the low price, Custom the high one.

**Settings** — `GET /settings` returns all; `PUT /settings/{key}` replaces one (the body is the
new value):

| Key                    | Value                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `bankAccounts`         | `[{ "bank", "accountName", "accountNumber", "branch"? }]` (1–5) — shown on order pages, emails and the PDF |
| `gcashAccounts`        | `[{ "accountName", "number" }]` (1–3) — GCash Send Money details shown on order pages, emails and the PDF  |
| `minimumOrderCentavos` | integer, `0` = no minimum                                                                                  |
| `pickup`               | `{ "enabled", "label", "address", "payOnPickupAllowed" }`                                                  |
| `announcement`         | `{ "enabled", "text", "href" }` — top banner; `href` must be a site path or `https://`                     |
| `vat`                  | `{ "mode": "inclusive"\|"exclusive", "rateBps": 1200 }`                                                    |

**Delivery zones** — `GET /delivery-zones`; `PATCH /delivery-zones/{code}` with
`{ name?, feeCentavos? (null = quoted after the order), codAllowed?, isActive?, regionCodes?,
provinceCodes? }` (10-digit PSGC codes; a province match wins over a region match).

**Operations** — `GET /ops/outbox?status=FAILED|PENDING` shows email and CRM outbox counts
and the latest problem rows; `POST /ops/outbox` with `{ "type": "email"|"crm", "ids"?: [...] }`
re-queues FAILED rows (all of that type when `ids` is omitted) and sends them immediately.

## 3. Object schemas

### Order

```json
{
  "id": "cmwy5…",
  "orderNumber": "CPPMI-20261127-0001",
  "status": "PENDING_PAYMENT",
  "paymentStatus": "UNPAID",
  "paymentMethod": "BANK_TRANSFER",
  "fulfillment": "DELIVERY",
  "createdAt": "2026-11-27T02:07:02.000Z",
  "updatedAt": "2026-11-27T02:07:02.000Z",
  "paidAt": null,
  "customer": {
    "name": "Juan dela Cruz",
    "company": null,
    "email": "juan@example.com",
    "phone": "+639171234567",
    "type": "HOMEOWNER",
    "tin": null
  },
  "delivery": {
    "zone": "cavite",
    "region": { "code": "0400000000", "name": "CALABARZON" },
    "province": { "code": "0402100000", "name": "Cavite" },
    "city": { "code": "0402117000", "name": "Naic" },
    "barangay": { "code": "0402117005", "name": "Calubcob" },
    "street": "Lot 1 Blk 2, Sample Street",
    "landmark": null,
    "postalCode": "4110",
    "preferredDate": "2026-12-01",
    "siteContact": { "name": "Pedro", "phone": "0918 000 0000" }
  },
  "items": [
    {
      "productId": "…",
      "variantId": "…",
      "productCode": "C-RP100",
      "productName": "Roofing Paint",
      "variantKind": "CUSTOM",
      "colorName": "SM Blue",
      "colorHex": "#1F5FA8",
      "customColorCode": null,
      "unit": "gal",
      "quantity": 4,
      "unitPriceCentavos": 110000,
      "lineTotalCentavos": 440000
    }
  ],
  "amounts": {
    "currency": "PHP",
    "subtotalCentavos": 440000,
    "deliveryFeeCentavos": 50000,
    "discountCentavos": 0,
    "vatMode": "INCLUSIVE",
    "vatRateBps": 1200,
    "vatCentavos": 52500,
    "totalCentavos": 490000
  },
  "payment": {
    "paymongoCheckoutSessionId": null,
    "paymongoPaymentId": null,
    "methodUsed": null,
    "reference": null
  },
  "notes": { "customer": "Call before delivery", "admin": null },
  "uploads": [
    {
      "id": "cmwy6…",
      "kind": "PROOF_OF_PAYMENT",
      "mimeType": "image/jpeg",
      "sizeBytes": 71266,
      "originalName": "receipt.jpg",
      "createdAt": "…",
      "downloadUrl": "https://<site>/api/v1/uploads/cmwy6…"
    }
  ],
  "history": [
    {
      "from": null,
      "to": "PENDING_PAYMENT",
      "actor": "CUSTOMER",
      "note": "Order placed online",
      "at": "…"
    }
  ],
  "links": {
    "customerPage": "https://<site>/order/<token>",
    "pdf": "https://<site>/api/orders/<token>/pdf"
  }
}
```

- `delivery` is `null` for pick-up; `province` is `null` for Metro Manila. Codes are 10-digit
  PSGC codes.
- `deliveryFeeCentavos` is `null` while a quoted-zone fee is unknown (the total excludes it).
- `variantKind`: `STANDARD`, `WHITE`, `BLACK` or `CUSTOM`. For custom colors, `colorName` is a
  factory color and/or `customColorCode` holds the customer's code (a picked color is sent as
  a hex like `#4285A6`).
- Enums — `status`: see the table above; `paymentStatus`: `UNPAID`, `AWAITING_VERIFICATION`,
  `PAID`, `FAILED`, `REFUNDED`; `paymentMethod`: `GCASH`, `BANK_TRANSFER`, `COD` (offered at
  checkout since Nov 2026), plus `PAYMONGO` and `PAY_ON_PICKUP` on older orders. GCash and bank
  transfer orders get a customer-uploaded proof (`order.payment_proof_uploaded`); confirm them with
  `paymentStatus: "PAID"`; `customer.type`: `HOMEOWNER`, `CONTRACTOR`, `COMPANY`, `DEALER`.

### Lead

```json
{
  "id": "cmwy7…",
  "reference": "INS-20261127-0001",
  "type": "SITE_INSPECTION",
  "status": "NEW",
  "createdAt": "…",
  "updatedAt": "…",
  "contact": {
    "name": "Maria Santos",
    "company": "ACME",
    "email": "maria@example.com",
    "phone": "0917 123 4567"
  },
  "message": "Roof deck leaks near the drain",
  "adminNotes": null,
  "consentAt": "…",
  "inspection": {
    "projectAddress": "Naic, Cavite",
    "projectType": "Roof deck waterproofing",
    "approxAreaSqm": 120,
    "preferredDate": "2026-12-03"
  },
  "quoteItems": [],
  "dealerApplication": null,
  "uploads": [{ "id": "…", "kind": "INSPECTION_PHOTO", "downloadUrl": "…" }]
}
```

- `type`: `SITE_INSPECTION` (prefix `INS-`), `QUOTATION` (`QUO-`), `DEALER_APPLICATION`
  (`AGT-`; `DLR-` before Nov 2026), `CONTACT` (`MSG-`). Only the matching detail object is filled.
- `quoteItems[]`: `{ productId, productName, colorName, unit, quantity, note }` — `productId`
  is `null` for "other / not listed" items.
- `dealerApplication`: `{ businessName, businessType, businessAddress, tin, yearsInBusiness,
areasCovered, estMonthlyVolume }`.
  Since 2026-11-28 this carries **"Become an Agent"** applications (people who refer waterproofing
  projects for a commission). Names are unchanged for compatibility; meaning of the fields:
  `businessName` = company name, or the applicant's own name when they apply as an individual;
  `businessType` = one of "Freelance / sales agent", "Contractor / applicator", "Architect /
  engineer", "Property or building manager", "Hardware / paint store", "Other";
  `businessAddress` = city/town they're based in; `yearsInBusiness` = years of experience;
  `estMonthlyVolume` = projects they could refer per month.

---

## 4. Suggested sync design for the CRM/HRIS

1. **Receive webhooks** and store them by `id` (idempotent).
2. **Reconcile periodically** with `GET /orders?updatedSince=<last sync>` and
   `GET /leads?updatedSince=<last sync>` in case a webhook was missed.
3. **Drive the order lifecycle** with `PATCH /orders/{orderNumber}`; the website emails the
   customer at each step, so the CRM doesn't need to.
4. **Use one API key per system** (CRM, HRIS, reporting) with only the scopes it needs, and
   revoke keys you stop using.
