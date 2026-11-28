import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {publicLanguages, publicPath, publicPaths} from "../../lib/i18n/public-site";

test("a visitor can find a template and open it in the invoice builder", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View all templates" }).click();
  await expect(page.locator("main .mk-card")).toHaveCount(12);
  await page.getByRole("link", { name: "Atelier", exact: true }).click();
  await expect(page).toHaveURL(/\/templates\/atelier$/);
  await page.getByRole("link", { name: "Use this template" }).click();
  await expect(page).toHaveURL(/\/generator\?template=atelier$/);
});

for (const width of [360, 768, 1440]) {
  test(`public pages fit a ${width}px viewport and pass accessibility checks`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/pricing", "/privacy", "/templates", "/templates/ledger"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(result.violations, path).toEqual([]);
    }
  });
}

test("sitemap contains only public routes and unknown templates return 404", async ({
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(await (await request.get("/robots.txt")).text()).toContain("Allow: /sitemap.xml$");
  expect(sitemap.status()).toBe(200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  const expected = ["/generator", ...publicLanguages.flatMap(lang => publicPaths.map(path => publicPath(lang,path)))];
  expect(urls.sort()).toEqual(expected.sort());
  expect((await request.get("/templates/unknown-template")).status()).toBe(404);
});

test("locales preserve the current template and expose canonical alternates", async ({page}) => {
  await page.setViewportSize({width:360,height:800});
  await page.goto("/templates/atelier");
  await page.locator(".mk-languages summary").click();
  await page.getByRole("link", {name:"العربية",exact:true}).click();
  await expect(page).toHaveURL(/\/ar\/templates\/atelier$/);
  await expect(page.locator("html")).toHaveAttribute("dir","rtl");
  await expect(page.locator("html")).toHaveAttribute("lang","ar");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href","https://fakturas.com/ar/templates/atelier");
  await expect(page.locator("link[hreflang]")).toHaveCount(6);
  await expect(page.getByRole("link",{name:"استخدم هذا القالب"})).toHaveAttribute("href","/generator?template=atelier&lang=ar");
  for (const path of ["/fr","/es/pricing","/de/templates","/ar/privacy"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang",path.slice(1,3));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    expect((await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze()).violations,path).toEqual([]);
  }
});
