import { expect, test, type Page } from "@playwright/test";

/** Pages must never be wider than the screen (sideways scrolling breaks taps on phones). */
async function expectNoHorizontalOverflow(page: Page, path: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `${path} overflows horizontally`).toBeLessThanOrEqual(clientWidth + 1);
}

/**
 * End-to-end purchase: shop search → product (color required) → basket → 4-step checkout
 * (pick-up, GCash) → order confirmation with GCash instructions.
 *
 * Creates a real order (customer e2e.test@example.com) — run it against a development or
 * staging database, never production.
 */
test("customer can find a paint, choose a color and place a pick-up order", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);

  // ── shop search ──
  await page.goto("/shop");
  await page.getByPlaceholder(/Search by name or code/).fill("RP100");
  const card = page.getByRole("link", { name: "Roofing Paint", exact: true });
  await expect(card).toBeVisible();
  await card.click();
  // First hit on a cold `next start` (and a 1-connection local DB pool shared with link
  // prefetches) can take several seconds — allow for it.
  await expect(page.getByRole("heading", { level: 1, name: "Roofing Paint" })).toBeVisible({
    timeout: 20_000,
  });

  // ── a color is required before Add to Basket ──
  const addButton = page.getByRole("button", { name: "Add to Basket" });
  await expect(addButton).toBeDisabled();
  await page.getByRole("radio", { name: "White" }).click();
  await expect(addButton).toBeEnabled();
  await addButton.click();

  // ── basket drawer ──
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Roofing Paint")).toBeVisible();
  await expect(drawer.getByText(/White/)).toBeVisible();
  await drawer.getByRole("link", { name: "Checkout" }).click();

  // ── step 1: details ──
  await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible();
  await page.getByLabel(/Full name/).fill("E2E Test Customer");
  await page.getByLabel(/^Email/).fill("e2e.test@example.com");
  await page.getByLabel(/Mobile number/).fill("0917 123 4567");
  await page.getByLabel(/I am a/).selectOption("HOMEOWNER");
  await page.getByRole("button", { name: "Continue" }).click();

  // ── step 2: free pick-up ──
  await page.getByRole("radio", { name: /Free pick-up/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  // ── step 3: payment ──
  await page.getByRole("radio", { name: /GCash/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  // ── step 4: review + place order ──
  await expect(page.getByRole("heading", { name: "Review your order" })).toBeVisible();
  if (!isMobile) await expect(page.getByText("Free pick-up").first()).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Place order/ }).click();

  // ── confirmation ──
  await page.waitForURL(/\/order\/[A-Za-z0-9_-]{20,}/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: /Thank you, E2E!/ })).toBeVisible();
  await expect(page.getByText(/CPPMI-\d{8}-\d{4}/).first()).toBeVisible();
  await expect(page.getByText("Next step: pay by GCash")).toBeVisible();
  await expect(page.getByRole("link", { name: /Download order form/ })).toBeVisible();

  // basket cleared after ordering
  const basket = await page.evaluate(() => localStorage.getItem("cppmi-cart"));
  expect(JSON.parse(basket ?? "{}").state?.lines ?? []).toHaveLength(0);
});

test("key pages render, fit the screen and link together", async ({ page }) => {
  for (const [path, heading] of [
    ["/", /Industrial paint/],
    ["/paint-systems", /What are you/],
    ["/technical-data-sheets", /Technical/],
    ["/book-inspection", /look at your site/],
    ["/contact", /here to/],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expectNoHorizontalOverflow(page, path);
  }
  for (const path of ["/shop", "/basket", "/checkout", "/request-quote", "/agents"]) {
    await page.goto(path);
    await expectNoHorizontalOverflow(page, path);
  }
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByText(/peeled off/)).toBeVisible();
});
