/**
 * F13 Connect Gmail and Calendar on /connect (production server; GOOGLE_* env removed in
 * playwright.config.ts, so no Google call is ever made).
 *
 * 1. Not set up: the real status says configured:false and there is no Google button.
 * 2. Back from Google with ?gmail=error (status mocked as configured): the error shows, the
 *    query is dropped from the URL, and no address is on the page.
 * The StrictMode (next dev) side of 2 is covered by takeGmailOutcome's unit test.
 */
import { expect, test } from "@playwright/test";
import { E2E_ADMIN_SECRET } from "./env";

async function unlock(page: import("@playwright/test").Page) {
  await page.goto("/admin");
  await page.getByLabel("Admin secret").fill(E2E_ADMIN_SECRET);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByLabel("Admin secret")).toHaveCount(0);
}

test("Google connect: hidden when not set up; ?gmail=error shows the error once", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await unlock(page);

  const status = await page.request.get("/api/connect/gmail");
  expect(status.status()).toBe(200);
  expect(await status.json()).toEqual({ configured: false, lastImport: null, calendarImport: null });
  await page.goto("/connect");
  await expect(page.getByRole("button", { name: "Add your buyers (CSV)" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Gmail and Calendar/ })).toHaveCount(0);
  // The card still shows, with only "Show an example".
  await expect(page.getByRole("region", { name: "Gmail and Calendar" }).getByRole("button", { name: "Show an example" })).toBeVisible();

  await page.route("**/api/connect/gmail", (route) => route.fulfill({ json: { configured: true, lastImport: null, calendarImport: null } }));
  await page.goto("/connect?gmail=error");
  await expect(page.getByText("Couldn't read your Google account")).toBeVisible();
  await expect(page.getByRole("link", { name: "Connect Gmail and Calendar" })).toHaveAttribute("href", "/api/connect/gmail/start");
  await expect(page).toHaveURL(/\/connect$/);
  expect(await page.locator("main").innerText()).not.toContain("@");
  expect(errors).toEqual([]);
});

test("Google connect: a DEMO_BRAND_DOMAINS stand-in match shows the seeded brand with '(demo stand-in)', at 1440 and 375", async ({ page }) => {
  await unlock(page);
  const lumen = { brandId: "br_lumen", name: "Lumen Skincare (demo stand-in)", domain: "lumenskincare.example", lastDate: "2026-11-28" };
  const now = new Date().toISOString();
  await page.route("**/api/connect/gmail", (route) =>
    route.fulfill({
      json: {
        configured: true,
        lastImport: { scanned: 500, distinctDomains: 40, timedOut: false, importedAt: now, brands: [{ ...lumen, messages: 3 }] },
        calendarImport: { scanned: 120, distinctDomains: 30, timedOut: false, capped: false, importedAt: now, brands: [{ ...lumen, meetings: 2 }] },
      },
    }),
  );
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    await page.goto("/connect");
    const list = page.getByRole("list", { name: "Network brands in your Gmail" });
    await expect(list.getByText("Lumen Skincare (demo stand-in)", { exact: true })).toBeVisible();
    await expect(page.getByText("From your Calendar: 2 meetings with Lumen Skincare (demo stand-in), last on Nov 28, 2026.")).toBeVisible();
    // No horizontal overflow at 375 with the longer name.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("Google connect: 'Show an example' without Google keys fills the normal result view, no request, at 1920, 1440 and 375", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await unlock(page);
  for (const width of [1920, 1440, 375]) {
    await page.setViewportSize({ width, height: width === 1920 ? 1080 : width === 375 ? 812 : 900 });
    await page.goto("/connect");
    // The button is in the server HTML, so it is visible before hydration and before the mount-time
    // status fetches (/api/connect/*). Wait for both, or the click is lost or those fetches land in
    // the "no request" list below.
    await page.waitForLoadState("networkidle");
    const card = page.getByRole("region", { name: "Gmail and Calendar" });
    const button = card.getByRole("button", { name: "Show an example" });
    await expect(button).toBeVisible();
    // Keys are not set in e2e: no real Connect link.
    await expect(card.getByRole("link", { name: /Gmail and Calendar/ })).toHaveCount(0);

    // The example is client-only: clicking makes no request at all.
    const requests: string[] = [];
    const onRequest = (r: import("@playwright/test").Request) => requests.push(r.url());
    page.on("request", onRequest);
    await button.click();
    const list = card.getByRole("list", { name: "Network brands in your Gmail" });
    await expect(list.getByText("Lumen Skincare", { exact: true })).toBeVisible();
    await expect(list.getByText("3 emails · last Nov 28, 2026")).toBeVisible();
    await expect(list.getByText("Glow Agency", { exact: true })).toBeVisible();
    await expect(card.getByText("From your Calendar: 2 meetings with Lumen Skincare, last on Nov 28, 2026.")).toBeVisible();
    page.off("request", onRequest);
    expect(requests.filter((u) => u.includes("/api/"))).toEqual([]);

    // Looks like a normal import result: no sample/example label on it.
    for (const id of ["gmail-result", "calendar-result"]) {
      expect(await card.locator(`section[aria-labelledby="${id}"]`).innerText()).not.toMatch(/sample|invented|demo/i);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});
