import {expect, test} from "@playwright/test";
import {join} from "node:path";
import {publicLanguages, publicPath} from "../../lib/i18n/public-site";

for (const locale of publicLanguages) {
  test(`brand assets and responsive layout in ${locale}`, async ({page, request}) => {
    test.setTimeout(90000);
    const previews = process.env.FAKTURAS_BRAND_PREVIEWS;
    const icon = "/brand/fakturas-mark.png";
    const png = await request.get(icon);
    expect(png.headers()["content-type"]).toContain("image/png");
    const ico = await request.get("/favicon.ico");
    expect((await ico.body()).subarray(22).equals(await png.body())).toBe(true);
    for (const path of ["/", "/tools", "/templates", "/pricing", "/about", "/contact"]) {
      await page.goto(publicPath(locale, path));
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", icon);
      await expect(page.locator("html")).toHaveAttribute("dir",locale==="ar"?"rtl":"ltr");
      for (const width of [1440,390]) {
        await page.setViewportSize({width, height:width===390?844:900});
        await page.evaluate(async () => { await document.fonts.ready; });
        expect(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(width);
        const heading = page.locator("h1").first();
        await expect(heading).toHaveCSS("font-family", locale==="ar"?/Tajawal/:/Saira Condensed/);
        await expect(heading).toHaveCSS("font-weight","700");
        if (path === "/") {
          const lines = await heading.evaluate(el=>Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
          expect.soft(lines,locale+" "+width).toBe(2);
          await expect(page.locator(".invoice-intro > p")).toHaveCSS("font-family",locale==="ar"?/^Tajawal/:/^Saira,/);
          await expect(page.locator(".mk-desktop-links a").first()).toHaveCSS("font-weight","500");
          await expect(page.locator(".mk-feature-grid h2").first()).toHaveCSS("font-weight","600");
          await expect(page.locator(".account-register").first()).toHaveAttribute("href",publicPath(locale,"/account/create"));
          await expect(page.locator(".account-entry:not(.account-register)").first()).toHaveAttribute("href",publicPath(locale,"/account/sign-in"));
        }
        if (previews) {
          await page.screenshot({animations:"disabled",path:join(previews,`brand-${path.slice(1)||"home"}-${locale}-${width}.png`)});
        }
      }
    }
    const fonts = await page.evaluate(()=>performance.getEntriesByType("resource").map(e=>e.name).filter(n=>n.includes("/tajawal/")));
    expect(fonts.length>0).toBe(locale==="ar");
    await page.goto("/generator?lang="+locale);
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:width===390?844:900});
      await expect(page.locator(".doc-form label").first()).toBeVisible();
      await page.evaluate(async()=>{await document.fonts.ready;});
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(previews) await page.screenshot({path:join(previews,`brand-generator-${locale}-${width}.png`)});
    }
  });
}
