/**
 * Creator sign-in gate (Supabase Auth, src/proxy.ts).
 * - Auth OFF (default e2e run): `/` and the other creator pages load directly, no account bar,
 *   and /signin forwards to the start page.
 * - Auth ON (only with E2E_AUTH=1 and NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY in the shell): creator
 *   pages redirect to /signin?next=<path>; judges' pages, /brief and /api stay open.
 */
import { expect, test } from "@playwright/test";

const AUTH_ON =
  process.env.E2E_AUTH === "1" && Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) && Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

test.describe("auth off", () => {
  test.skip(AUTH_ON, "sign-in is on for this run");

  test("creator pages load directly and /signin forwards on", async ({ page }) => {
    for (const path of ["/", "/connect", "/managers"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      expect(new URL(page.url()).pathname, path).toBe(path);
    }
    await expect(page.getByTestId("account-bar")).toHaveCount(0);
    await page.goto("/signin?next=%2Fconnect");
    await expect(page).toHaveURL(/\/connect$/);
  });
});

test.describe("auth on", () => {
  test.skip(!AUTH_ON, "set E2E_AUTH=1 and the Supabase vars to run");

  test("creator pages redirect to sign-in; open pages do not", async ({ page, request }) => {
    for (const path of ["/", "/connect", "/managers", "/check/chk_missing"]) {
      await page.goto(path);
      const url = new URL(page.url());
      expect(url.pathname, path).toBe("/signin");
      if (path !== "/") expect(url.searchParams.get("next"), path).toBe(path);
    }
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    for (const path of ["/join", "/admin"]) {
      await page.goto(path);
      expect(new URL(page.url()).pathname, path).toBe(path);
    }
    const api = await request.get("/api/checks/chk_missing");
    expect(api.status()).not.toBe(307);
  });
});
