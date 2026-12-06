/**
 * QA e2e (fix/field-motion): the bridge field's animated ::after layer.
 * - ::after holds only the lit ember arc + dot, fixed, pointer-events none, z-index -1 (behind
 *   content inside the isolated root). Under no-preference it carries the SMIL loop; under
 *   prefers-reduced-motion: reduce it is the still arc, and ::before + ::after paint exactly the
 *   old single-layer static field (pixel compare against the pre-change SVG, injected in-page).
 * - ::after never shows below 1200px, on /connect (data-arcs="off"), under prefers-contrast:
 *   more, on the board (/check/[id], data-theme="board") or on /managers (data-field).
 * - The layer never intercepts clicks: at 1920 the primary "Find insiders" button is the hit
 *   target at its centre and a real click opens the board.
 */
import { expect, request, test, type Browser, type Page } from "@playwright/test";
import { E2E_ADMIN_SECRET, E2E_BASE_URL } from "./env";

const PHONE = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } as const;
const HD = { viewport: { width: 1920, height: 1080 } } as const;
const LIT_MARK = "M-120 900C-120 669 86 519 353 450"; // the lit ember arc
const ARC_MARK = "M-120 900C-120 240"; // outermost nested arc (::before only)

async function resetDemo() {
  const api = await request.newContext({ baseURL: E2E_BASE_URL });
  const res = await api.post("/api/admin/reset", { data: {}, headers: { "x-admin-secret": E2E_ADMIN_SECRET } });
  await api.dispose();
  expect(res.status(), "demo reset").toBe(200);
}

test.beforeEach(resetDemo);
test.afterEach(resetDemo);

async function pseudo(page: Page) {
  await expect(page.locator("[data-theme-root]").first()).toBeAttached({ timeout: 20_000 });
  // Wait for the stylesheet: before it applies, the root's pseudo-elements read as empty styles.
  await expect
    .poll(() => page.locator("[data-theme-root]").first().evaluate((el) => getComputedStyle(el, "::before").position), { timeout: 20_000 })
    .not.toBe("");
  return page.locator("[data-theme-root]").first().evaluate((el) => {
    const a = getComputedStyle(el, "::after");
    const b = getComputedStyle(el, "::before");
    return {
      theme: el.getAttribute("data-theme"),
      after: {
        content: a.content,
        display: a.display,
        position: a.position,
        pointerEvents: a.pointerEvents,
        zIndex: a.zIndex,
        image: a.backgroundImage,
      },
      before: { image: b.backgroundImage, animation: b.animationName },
    };
  });
}

/** ::after is absent or painted nothing of the bridge. */
function expectNoLitLayer(p: Awaited<ReturnType<typeof pseudo>>, where: string) {
  const hidden = p.after.display === "none" || p.after.content === "none" || !p.after.image.includes(LIT_MARK);
  expect(hidden, `${where}: ::after must not show (${p.after.display} ${p.after.content})`).toBe(true);
}

test("motion layer: animated with no-preference, still under reduce; fixed, behind content, click-through", async ({ browser }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      const ctx = await browser.newContext({ ...HD, colorScheme, reducedMotion });
      const page = await ctx.newPage();
      for (const url of ["/", "/join?slot=a"]) {
        await page.goto(url);
        const p = await pseudo(page);
        const where = `${url} ${colorScheme} ${reducedMotion}`;
        expect(p.after.display, where).not.toBe("none");
        expect(p.after.position, where).toBe("fixed");
        expect(p.after.pointerEvents, where).toBe("none");
        expect(p.after.zIndex, where).toBe("-1");
        expect(p.after.image, where).toContain(LIT_MARK);
        // The lit arc lives only in ::after now; ::before keeps the nested arcs and never moves.
        expect(p.before.image, where).toContain(ARC_MARK);
        expect(p.before.image, where).not.toContain(LIT_MARK);
        expect(p.before.animation, where).toBe("none");
        if (reducedMotion === "reduce") {
          expect(p.after.image, `${where} still`).not.toContain("<animate");
          // Same stroke and dot as the old static field.
          const op = colorScheme === "light" ? ".45" : ".38";
          expect(p.after.image).toContain(`<path d='${LIT_MARK}' stroke='%23ff8f45' stroke-opacity='${op}' stroke-width='1.8' fill='none' stroke-linecap='round'/>`);
          expect(p.after.image).toContain(`<circle cx='353' cy='450' r='4' fill='%23ff8f45' fill-opacity='.7'/>`);
        }
        else expect(p.after.image, `${where} moves`).toContain("<animate");
      }
      await ctx.close();
    }
  }
});

// The pre-change single-layer field (main before fix/field-motion), verbatim.
const OLD = {
  light:
    `radial-gradient(52rem 34rem at 50% 92%, rgb(255 140 70 / 0.16), transparent 70%), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 900' preserveAspectRatio='none'><path d='M-120 900C-120 240 1560 240 1560 900' stroke='%2315171c' stroke-opacity='.10' stroke-width='1.2' fill='none'/><path d='M-40 900C-40 340 1480 340 1480 900' stroke='%2315171c' stroke-opacity='.08' stroke-width='1.2' fill='none'/><path d='M40 900C40 440 1400 440 1400 900' stroke='%2315171c' stroke-opacity='.06' stroke-width='1.2' fill='none'/><path d='M120 900C120 540 1320 540 1320 900' stroke='%2315171c' stroke-opacity='.05' stroke-width='1.2' fill='none'/><path d='M-120 900C-120 669 86 519 353 450' stroke='%23ff8f45' stroke-opacity='.45' stroke-width='1.8' fill='none' stroke-linecap='round'/><circle cx='353' cy='450' r='4' fill='%23ff8f45' fill-opacity='.7'/><circle cx='1286' cy='560' r='3' fill='%2315171c' fill-opacity='.25'/><circle cx='186' cy='610' r='3' fill='%2315171c' fill-opacity='.25'/></svg>")`,
  dark:
    `radial-gradient(52rem 34rem at 50% 92%, rgb(255 122 48 / 0.22), transparent 70%), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 900' preserveAspectRatio='none'><path d='M-120 900C-120 240 1560 240 1560 900' stroke='%23ffffff' stroke-opacity='.09' stroke-width='1.2' fill='none'/><path d='M-40 900C-40 340 1480 340 1480 900' stroke='%23ffffff' stroke-opacity='.07' stroke-width='1.2' fill='none'/><path d='M40 900C40 440 1400 440 1400 900' stroke='%23ffffff' stroke-opacity='.05' stroke-width='1.2' fill='none'/><path d='M120 900C120 540 1320 540 1320 900' stroke='%23ffffff' stroke-opacity='.04' stroke-width='1.2' fill='none'/><path d='M-120 900C-120 669 86 519 353 450' stroke='%23ff8f45' stroke-opacity='.38' stroke-width='1.8' fill='none' stroke-linecap='round'/><circle cx='353' cy='450' r='4' fill='%23ff8f45' fill-opacity='.7'/><circle cx='1286' cy='560' r='3' fill='%23ffffff' fill-opacity='.25'/><circle cx='186' cy='610' r='3' fill='%23ffffff' fill-opacity='.25'/></svg>")`,
} as const;

/**
 * Compares two PNGs in 4x4 px blocks (mean colour per block) and counts blocks whose largest
 * channel differs by more than 8/255. The cropped ::after rasterizes the lit arc in a 670.67 px
 * box instead of the full viewport, so its antialiasing can shift by under a pixel (single
 * pixels up to ~100/255 at the dot edge; invisible at 4x zoom). Block means absorb that; a real
 * change (colour, opacity, missing or doubled arc, moved dot) shifts hundreds of blocks and fails.
 * Measured on 092c274: up to 4 blocks at the dot edge, worst 20/255; the limit is 12.
 */
async function diffBlocks(page: Page, a: Buffer, b: Buffer) {
  return page.evaluate(
    async ([da, db]) => {
      const load = (src: string) =>
        new Promise<HTMLImageElement>((ok, bad) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.onerror = bad;
          i.src = src;
        });
      const [ia, ib] = await Promise.all([load(da), load(db)]);
      const px = (img: HTMLImageElement) => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d")!;
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, c.width, c.height).data;
      };
      const pa = px(ia);
      const pb = px(ib);
      const W = ia.width;
      const H = ia.height;
      const N = 4;
      let off = 0;
      let worst = 0;
      const box = [W, H, -1, -1];
      for (let by = 0; by + N <= H; by += N) {
        for (let bx = 0; bx + N <= W; bx += N) {
          const sum = [0, 0, 0];
          for (let y = by; y < by + N; y++) {
            for (let x = bx; x < bx + N; x++) {
              const i = (y * W + x) * 4;
              for (let c = 0; c < 3; c++) sum[c] += pa[i + c] - pb[i + c];
            }
          }
          const d = Math.max(...sum.map((v) => Math.abs(v) / (N * N)));
          worst = Math.max(worst, d);
          if (d > 8) {
            off++;
            box[0] = Math.min(box[0], bx);
            box[1] = Math.min(box[1], by);
            box[2] = Math.max(box[2], bx);
            box[3] = Math.max(box[3], by);
          }
        }
      }
      return { off, worst: Math.round(worst), box: box.join(",") };
    },
    [`data:image/png;base64,${a.toString("base64")}`, `data:image/png;base64,${b.toString("base64")}`] as const,
  );
}

test("reduced motion paints exactly the old static field at 1920x1080", async ({ browser }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    const ctx = await browser.newContext({ ...HD, colorScheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.locator("[data-theme-root]").first()).toBeAttached({ timeout: 20_000 });
    // Field only: hide the page content so the comparison sees just the two background layers.
    await page.addStyleTag({ content: "[data-theme-root] > * { visibility: hidden !important; }" });
    await page.waitForTimeout(250); // let the injected style paint
    const now = await page.screenshot({ animations: "disabled" });
    const old = await page.addStyleTag({
      content: `[data-theme-root].field::before { background-image: ${OLD[colorScheme]} !important; }
                [data-theme-root].field::after { display: none !important; }`,
    });
    await page.waitForTimeout(250);
    const before = await page.screenshot({ animations: "disabled" });
    await old.evaluate((n) => (n as Element).remove());
    const d = await diffBlocks(page, now, before);
    expect(d.off, `${colorScheme}: ${d.off} 4x4 blocks differ, worst ${d.worst}/255, box ${d.box}`).toBeLessThanOrEqual(12);
    await ctx.close();
  }
});

async function hiddenAt(browser: Browser, opts: Parameters<Browser["newContext"]>[0], urls: string[], label: string, contrast?: "more") {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  if (contrast) await page.emulateMedia({ contrast });
  for (const url of urls) {
    await page.goto(url);
    expectNoLitLayer(await pseudo(page), `${url} ${label}`);
  }
  await ctx.close();
}

test("no motion layer on phones, below 1200px, on /connect, or under prefers-contrast: more", async ({ browser }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await hiddenAt(browser, { ...PHONE, colorScheme, reducedMotion: "no-preference" }, ["/", "/join?slot=a", "/connect"], `375 ${colorScheme}`);
    await hiddenAt(browser, { viewport: { width: 1199, height: 800 }, colorScheme, reducedMotion: "no-preference" }, ["/", "/join?slot=a"], `1199 ${colorScheme}`);
    await hiddenAt(browser, { ...HD, colorScheme, reducedMotion: "no-preference" }, ["/connect"], `1920 ${colorScheme}`);
    await hiddenAt(browser, { ...HD, colorScheme, reducedMotion: "no-preference" }, ["/", "/join?slot=a"], `1920 ${colorScheme} contrast more`, "more");
  }
});

test("1920: primary button takes the click over the field; board and /managers get no bridge layer", async ({ browser }) => {
  const ctx = await browser.newContext({ ...HD, colorScheme: "dark", reducedMotion: "no-preference" });
  const admin = await ctx.newPage();
  await admin.goto("/admin");
  await admin.getByLabel("Admin secret").fill(E2E_ADMIN_SECRET);
  await admin.getByRole("button", { name: "Unlock" }).click();
  await expect(admin.getByLabel("Admin secret")).toHaveCount(0);
  expectNoLitLayer(await pseudo(admin), "/admin");

  const page = await ctx.newPage();
  await page.goto("/");
  await page.getByLabel("Which brand do you want to reach?").fill("Lumen Skincare");
  const button = page.getByRole("button", { name: "Find insiders" });
  await expect(button).toBeVisible();
  // Hit test at the button centre: the button (or a child), never the field root.
  const hit = await button.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { ok: !!top && (top === el || el.contains(top)), tag: top?.tagName, root: top?.hasAttribute("data-theme-root") ?? false };
  });
  expect(hit.ok, `hit ${hit.tag} root=${hit.root}`).toBe(true);
  // A real (non-forced) click, so Playwright's own actionability/obstruction check runs too.
  await button.click();
  await page.waitForURL(/\/check\/[^/]+$/, { timeout: 30_000 });
  await expect(page.getByRole("list", { name: "Warm paths, best first" })).toBeVisible({ timeout: 30_000 });
  const board = await pseudo(page);
  expect(board.theme).toBe("board");
  expectNoLitLayer(board, "board");
  expect(board.before.image, "board keeps its own field, no bridge arcs").not.toContain(ARC_MARK);

  await page.goto("/managers");
  expectNoLitLayer(await pseudo(page), "/managers");
  await ctx.close();
});
