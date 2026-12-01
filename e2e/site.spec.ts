import { expect, test } from "@playwright/test";

// pytn.lol is a #242424 coming-soon placeholder until the real site is designed.
// Blog/projects routes are parked under src/pages/_* and not built; their
// E2E tests live in git history (commit e127bb5) and come back with them.

const BACKGROUND = "rgb(36, 36, 36)"; // #242424

test("home renders centered 24px white coming soon in Geist Mono", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on(
    "console",
    (msg) => msg.type() === "error" && errors.push(msg.text()),
  );

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("pytn.lol");
  await expect(page.locator("body")).toHaveCSS("background-color", BACKGROUND);

  const label = page.locator("main p");
  await expect(label).toHaveText("coming soon");
  await expect(label).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(label).toHaveCSS("font-size", "24px");
  await expect(label).toHaveCSS("font-family", /Geist Mono/);

  await page.evaluate(() => document.fonts.ready);
  const fontLoaded = await page.evaluate(() =>
    [...document.fonts].some(
      (f) => f.family.includes("Geist Mono") && f.status === "loaded",
    ),
  );
  expect(fontLoaded).toBe(true);

  const box = await label.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(Math.abs(box!.x + box!.width / 2 - viewport!.width / 2)).toBeLessThan(
    2,
  );
  expect(
    Math.abs(box!.y + box!.height / 2 - viewport!.height / 2),
  ).toBeLessThan(2);

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://pytn.lol/",
  );

  await testInfo.attach(`${testInfo.project.name}-home`, {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });
  expect(errors).toEqual([]);
});

test("parked routes are not published", async ({ request }) => {
  for (const path of ["/blog/", "/projects/", "/rss.xml"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("unknown pages get the blank 404 page", async ({ page }) => {
  const response = await page.goto("/definitely-not-a-page/");
  expect(response?.status()).toBe(404);
  await expect(page.locator("body")).toHaveCSS("background-color", BACKGROUND);
});

test("robots.txt points at the sitemap, and the sitemap exists", async ({
  request,
}) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://pytn.lol/sitemap-index.xml");
  expect((await request.get("/sitemap-index.xml")).ok()).toBe(true);
});
