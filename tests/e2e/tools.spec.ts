import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { publicLanguages, productPath, publicPath } from "../../lib/i18n/public-site";
import { documentTools } from "../../lib/i18n/additional-tools";

test("document tools open the correct localized editor and calculators respond to edits", async ({page})=>{
  for (const [slug,kind] of Object.entries(documentTools)) {
    await page.goto("/fr/tools/"+slug);
    await page.locator('main a[href^="/generator?doc="]').click();
    await expect(page.getByLabel("Type de document")).toHaveValue(kind);
    await expect(page.locator("html")).toHaveAttribute("lang","fr");
  }
  await page.goto("/tools/profit-margin-calculator");
  await page.getByLabel("Cost",{exact:true}).fill("70");
  await expect(page.locator(".mk-tool-result")).toContainText("30");
  await page.goto("/tools/sales-tax-calculator");
  await page.getByLabel("Sales tax rate (%)").fill("8.25");
  await expect(page.locator(".mk-tool-result")).toContainText("108.25");
});

test("new calculators and landing pages fit a narrow RTL viewport", async ({page})=>{
  await page.setViewportSize({width:320,height:768});
  for(const slug of ["profit-margin-calculator","sales-tax-calculator","credit-note-generator"]){
    await page.goto("/ar/tools/"+slug);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    const check = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    expect(check.violations.map(({id})=>id),slug).toEqual([]);
  }
});

test("free invoice tools calculate with localized inputs and expose validation", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tools");
  await page.getByRole("link", { name: "VAT calculator", exact: true }).click();
  const result = page.getByRole("region", { name: "Calculation" });
  await expect(result).toContainText("€120.00");
  await page.getByRole("combobox", { name: "Currency", exact: true }).selectOption("JPY");
  await page.getByLabel("Unit price before tax").fill("9.99");
  await expect(result).toContainText("Check the amounts");
  await page.getByLabel("Unit price before tax").fill("10");
  await expect(result).toContainText("¥24");
  await page.goto("/fr/tools/invoice-discount-calculator");
  await page.getByLabel("Prix unitaire hors taxe").fill("12,50");
  await expect(page.locator(".mk-tool-total dd")).toHaveText(/27,00/);
  await page.goto("/ar/tools/vat-calculator");
  await page.getByLabel("سعر الوحدة قبل الضريبة").fill("٥٠٫٥٠");
  await expect(page.locator(".mk-tool-total dd")).toHaveText(
    new Intl.NumberFormat("ar",{style:"currency",currency:"EUR"}).format(121.2),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect((await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze()).violations).toEqual([]);
});

test("every published URL serves its localized content and SEO metadata", async ({ page, request }) => {
  test.setTimeout(120_000);
  const response = await request.get("/sitemap.xml");
  const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]));
  expect(new Set(urls.map(url=>url.href)).size).toBe(urls.length);
  for (const url of urls) {
    const path = url.pathname + url.search;
    const lang = url.searchParams.get("lang") ?? url.pathname.match(/^\/(ar|de|es|fr)(?:\/|$)/)?.[1] ?? "en";
    const rendered = await request.get(path);
    expect(rendered.status(),path).toBe(200);
    expect(new URL(rendered.url()).pathname,path).toBe(url.pathname);
    const content = await page.evaluate(markup => {
      const doc = new DOMParser().parseFromString(markup,"text/html");
      return {
        locale:doc.documentElement.lang,
        restrictedLinks:Array.from(doc.querySelectorAll("a[href]"), link => new URL(link.getAttribute("href")!, "https://fakturas.com").pathname)
          .filter(path => /^\/(?:login|auth|onboarding|workspace|share|api\/billing)(?:\/|$)/.test(path)),
        brandMark:Array.from(doc.querySelectorAll(".mk-brand img, .doc-brand img")).some(image =>
          decodeURIComponent(image.getAttribute("src") ?? "").includes("/brand/fakturas-mark.png")),
        direction:doc.documentElement.dir,
        heading:doc.querySelector("main h1")?.textContent?.trim(),
        canonical:doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
        alternates:Array.from(doc.querySelectorAll("link[hreflang]")).map(link=>[link.getAttribute("hreflang"),link.getAttribute("href")]),
        description:doc.querySelector('meta[name="description"]')?.getAttribute("content"),
        schema:Array.from(doc.querySelectorAll('script[type="application/ld+json"]'), script => JSON.parse(script.textContent!)),
      };
    }, await rendered.text());
    expect(content.locale,path).toBe(lang);
    expect(content.restrictedLinks,path).toEqual([]);
    expect(content.brandMark,path).toBe(true);
    expect(content.direction,path).toBe(lang === "ar" ? "rtl" : "ltr");
    expect(content.heading,path).toBeTruthy();
    expect(content.description,path).toBeTruthy();
    expect(content.canonical,path).toBeTruthy();
    expect(new URL(content.canonical!).href,path).toBe(url.href);
    expect(content.alternates.map(([code])=>code).sort(),path).toEqual(["ar","de","en","es","fr","x-default"]);
    const normalizedAlternates = Object.fromEntries(content.alternates.map(([code,href]) => [code,new URL(href!).href]));
    const basePath = url.pathname.replace(/^\/(ar|de|es|fr)(?=\/|$)/,"") || "/";
    for (const code of publicLanguages) {
      const alternate = basePath === "/generator" ? productPath(code, basePath) : publicPath(code, basePath);
      expect(normalizedAlternates[code],path).toBe(new URL(alternate,"https://fakturas.com").href);
    }
    expect(normalizedAlternates["x-default"],path).toBe(normalizedAlternates.en);
    expect(content.schema,path).toEqual(expect.arrayContaining([expect.objectContaining({
      "@context":"https://schema.org", "@type":({"/generator":"WebApplication","/about":"AboutPage","/contact":"ContactPage"} as Record<string,string>)[basePath] ?? "WebPage",
      inLanguage:lang, url:url.href,
    })]));
    await rendered.dispose();
  }
});
