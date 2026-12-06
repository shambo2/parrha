/**
 * QA e2e: board map motion (PR fix/map-motion).
 *
 * - The answered sweep (Web Animations on paths inside [data-sweep]) fires when a route turns
 *   answered live (the scripted late answer), once: not again on later events, and not on an SSE
 *   reconnect (the client resumes from its cursor; replayed ids are ignored).
 * - A board that loads already answered draws the sweep overlay but never animates it.
 * - Reduced motion: no moving dots and no sweep overlay at all.
 *
 * Sweep calls are counted by wrapping Element.prototype.animate in an init script.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import { E2E_ADMIN_SECRET, E2E_TIMERS } from "./env";

const COUNT_SWEEPS = () => {
  const w = window as unknown as { __sweeps: number };
  w.__sweeps = 0;
  const orig = Element.prototype.animate;
  Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
    if (this.closest("[data-sweep]")) w.__sweeps += 1;
    return orig.apply(this, args);
  };
};

const sweeps = (page: Page) => page.evaluate(() => (window as unknown as { __sweeps: number }).__sweeps);

/** Unlocks /admin in a fresh context and creates a Lumen check; returns the board page. */
async function newLumenBoard(browser: Browser, opts: { reducedMotion?: "reduce" } = {}) {
  const ctx = await browser.newContext({ reducedMotion: opts.reducedMotion ?? "no-preference" });
  const admin = await ctx.newPage();
  await admin.goto("/admin");
  await admin.getByLabel("Admin secret").fill(E2E_ADMIN_SECRET);
  await admin.getByRole("button", { name: "Unlock" }).click();
  await expect(admin.getByLabel("Admin secret")).toHaveCount(0);
  await admin.close();
  const page = await ctx.newPage();
  await page.addInitScript(COUNT_SWEEPS);
  await page.goto("/");
  await page.getByLabel("Which brand do you want to reach?").fill("Lumen Skincare");
  await page.getByRole("button", { name: "Find insiders" }).click();
  await page.waitForURL(/\/check\/[^/]+$/, { timeout: 30_000 });
  await expect(page.getByRole("list", { name: "Warm paths, best first" })).toBeVisible({ timeout: 30_000 });
  return { ctx, page };
}

const LATE = E2E_TIMERS.DEMO_LATE_ANSWER_AFTER_MS + 20_000;

test("answered sweep fires once on the live change, not on reload or SSE reconnect", async ({ browser }) => {
  const errors: string[] = [];
  const { ctx, page } = await newLumenBoard(browser);
  page.on("pageerror", (e) => errors.push(e.message));

  // Before any answer: no sweep has run.
  await expect(page.locator("svg [data-node]").first()).toBeAttached({ timeout: 15_000 });
  expect(await sweeps(page)).toBe(0);

  // The scripted late answer turns one route answered live: the overlay appears and animates.
  await expect(page.locator("#ans_seed_late")).toBeVisible({ timeout: LATE });
  await expect(page.locator("[data-sweep]").first()).toBeAttached({ timeout: 10_000 });
  await expect.poll(() => sweeps(page), { timeout: 5_000 }).toBeGreaterThan(0);
  // Two paths (soft + core) per answered edge, nothing else.
  const edges = await page.locator("[data-sweep]").count();
  const first = await sweeps(page);
  expect(first).toBe(edges * 2);

  // Later renders and events (heartbeats, AI strip steps) don't re-fire it.
  await page.waitForTimeout(6_000);
  expect(await sweeps(page)).toBe(first);

  // SSE drop + reconnect: the stream resumes from its cursor, no replay re-fires the sweep.
  await ctx.setOffline(true);
  await page.waitForTimeout(2_500);
  await ctx.setOffline(false);
  await expect(page.getByText("Live", { exact: true }).first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1_500);
  expect(await sweeps(page)).toBe(first);

  // Once finished, the overlay is invisible again (opacity 0, no fill-forwards left on screen).
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.("[data-sweep]") && a.playState === "running").length,
  );
  expect(running).toBe(0);

  // Reload: the board loads already answered. The overlay is drawn but never animated.
  await page.reload();
  await expect(page.locator("[data-sweep]").first()).toBeAttached({ timeout: 15_000 });
  await page.waitForTimeout(1_500);
  expect(await sweeps(page)).toBe(0);

  expect(errors).toEqual([]);
  await ctx.close();
});

test("reduced motion: no moving dots, no sweep overlay", async ({ browser }) => {
  const { ctx, page } = await newLumenBoard(browser, { reducedMotion: "reduce" });
  await expect(page.locator("svg [data-node]").first()).toBeAttached({ timeout: 15_000 });
  await expect(page.locator("#ans_seed_late")).toBeVisible({ timeout: LATE });
  await page.waitForTimeout(1_000);
  await expect(page.locator("[data-particle]")).toHaveCount(0);
  await expect(page.locator("[data-sweep]")).toHaveCount(0);
  expect(await sweeps(page)).toBe(0);
  await ctx.close();
});
