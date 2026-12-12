import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {publicLanguages, publicPath, publicPaths, productPath} from "../../lib/i18n/public-site";

for (const viewport of [{width:1366,height:768},{width:1440,height:900},{width:1920,height:1080}]) {
  test(`homepage feature bar ends at the ${viewport.width}×${viewport.height} fold in each language`, async ({page}) => {
    await page.setViewportSize(viewport);
    for (const lang of publicLanguages) {
      await page.goto(publicPath(lang,"/"));
      await page.evaluate(() => document.fonts.ready);
      const features=page.locator(".mk-feature-grid article");
      await expect(features).toHaveCount(4);
      const fold = await page.evaluate(() => innerHeight);
      const title=await page.locator(".invoice-intro h1").evaluate(el=>({
        lines: Math.round(el.getBoundingClientRect().height/parseFloat(getComputedStyle(el).lineHeight)),
        overflow:el.scrollWidth>el.clientWidth+1
      }));
      expect(title,lang).toEqual({lines:2,overflow:false});
      const barEnd = await page.locator(".mk-features").evaluate(el => el.getBoundingClientRect().bottom);
      expect(Math.abs(barEnd - fold)).toBeLessThan(1);
      for (const el of await page.locator(".mk-library .mk-sectionhead > *").all()) {
        expect(await el.evaluate(node => node.getBoundingClientRect().top)).toBeGreaterThanOrEqual(fold);
      }
      for (const item of await page.locator(".mk-header, .invoice-art-page, .invoice-hero-actions a, .mk-features, .mk-feature-grid article").all()) {
        await expect(item).toBeInViewport({ratio:1});
      }
    }
  });
}

test("homepage presents a sample invoice and the FAQ matches its structured data", async ({page}) => {
  await page.goto("/");
  const invoice = page.getByRole("figure", {name: "Sample invoice"});
  await expect(invoice).toBeVisible();
  await expect(invoice.locator("tfoot")).toContainText("€2,200.00");
  await expect(invoice.getByRole("radio")).toHaveCount(0);
  await expect(page.locator('.invoice-hero a[href="/generator"]')).toBeVisible();
  await expect(page.locator(".guide-inner li")).toHaveCount(3);
  const schema = (await page.locator('script[type="application/ld+json"]').allTextContents())
    .map(json=>JSON.parse(json)).find(entity=>entity["@type"] === "FAQPage");
  const answers = await page.locator(".mk-questions details p").allTextContents();
  expect(schema.mainEntity.map((item:{acceptedAnswer:{text:string}})=>item.acceptedAnswer.text)).toEqual(answers);
});

test("a visitor can find a template and open it in the invoice builder", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View all templates" }).click();
  await expect(page.locator("main .mk-card")).toHaveCount(14);
  await page.getByRole("link", { name: "Atelier", exact: true }).click();
  await expect(page).toHaveURL(/\/templates\/atelier$/);
  await page.getByRole("link", { name: "Use this template" }).click();
  await expect(page).toHaveURL(/\/generator\?template=atelier$/);
});

test("a mobile editor keeps the chosen template when switching language through its menu", async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.goto("/generator?template=atelier");
  const menu = page.locator(".editor-language");
  const trigger = menu.locator("summary");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await menu.getByRole("link", {name:"العربية"}).click();
  await expect(page).toHaveURL(/template=atelier&lang=ar/);
  await expect(page.locator("html")).toHaveAttribute("dir","rtl");
  await expect(menu).not.toHaveAttribute("open", "");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test("every gallery card shows the entire invoice on a narrow screen", async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  for (const path of ["/templates", "/ar/templates"]) {
    await page.goto(path);
    const cards = page.locator(".mk-card");
    await expect(cards).toHaveCount(14);
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      const fits = await card.evaluate(element => {
        const mat = element.querySelector(".mk-mat")!.getBoundingClientRect();
        const sheet = element.querySelector(".mk-sheet")!.getBoundingClientRect();
        return sheet.width > 0 && sheet.height > 0 && sheet.top >= mat.top - 1 &&
          sheet.left >= mat.left - 1 && sheet.right <= mat.right + 1 && sheet.bottom <= mat.bottom + 1;
      });
      expect(fits, await card.innerText()).toBe(true);
    }
  }
});

for (const width of [360, 768, 1440]) {
  test(`public pages fit a ${width}px viewport and pass accessibility checks`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/pricing", "/privacy", "/terms", "/templates", "/templates/ledger"]) {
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
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /sitemap.xml$");
  expect(robots).toMatch(/^Disallow: \/$/m);
  expect(robots).not.toMatch(/^Allow: \/(?:workspace|login|onboarding|api|share|auth)/m);
  for (const lang of publicLanguages) {
    expect(robots).toContain("Allow: " + productPath(lang, "/generator") + "$");
  }
  expect(sitemap.status()).toBe(200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => {
      const url = new URL(match[1]);
      return url.pathname + url.search;
    },
  );
  const expected = publicLanguages.flatMap(lang => [
    productPath(lang,"/generator"),
    ...publicPaths.map(path => publicPath(lang,path)),
  ]);
  expect(urls.sort()).toEqual(expected.sort());
  expect((await request.get("/templates/unknown-template")).status()).toBe(404);
});

test("free pricing links directly to the four tools and localized terms", async ({ page }) => {
  for (const lang of publicLanguages) {
    await page.goto(publicPath(lang,"/pricing"));
    const links = page.locator("main li a");
    await expect(links).toHaveCount(4);
    for (const href of [productPath(lang,"/generator"), publicPath(lang,"/templates"), publicPath(lang,"/tools/vat-calculator"), publicPath(lang,"/tools/invoice-discount-calculator")]) {
      await expect(page.locator("main li").locator('a[href="' + href + '"]')).toBeVisible();
    }
    await expect(page.locator("main form,main button")).toHaveCount(0);
    await page.locator("footer").locator('a[href="' + publicPath(lang,"/terms") + '"]').click();
    await expect(page.locator("main h2")).toHaveCount(4);
    await expect(page.locator('main a[href="' + publicPath(lang,"/privacy") + '"]')).toBeVisible();
  }
});

test("public profiles, structured data and legal contacts agree in every language", async ({page}) => {
  const profiles = [
    "https://www.facebook.com/profile.php?id=61596918852792",
    "https://www.instagram.com/fakturasofficial/",
    "https://www.linkedin.com/company/fakturasofficial/",
    "https://www.pinterest.com/FakturasOfficial/",
  ];
  for (const lang of publicLanguages) {
    await page.goto(publicPath(lang, "/"));
    const visibleProfiles = await page.locator("footer a[rel=me]").evaluateAll(links => links.map(link => link.getAttribute("href")));
    expect(visibleProfiles).toEqual(profiles);
    const entities = (await page.locator('script[type="application/ld+json"]').allTextContents())
      .flatMap(json => JSON.parse(json)["@graph"] ?? []);
    expect(entities.find(entity => entity["@type"] === "Organization")).toMatchObject({
      email: "contact@fakturas.com", sameAs: profiles,
    });
    for (const path of ["/contact", "/privacy", "/terms"]) {
      await page.goto(publicPath(lang, path));
      await expect(page.locator('main a[href="mailto:contact@fakturas.com"]')).toHaveText("contact@fakturas.com");
      if (path === "/contact") {
        for (const profile of profiles) await expect(page.locator(`main a[href="${profile}"]`)).toBeVisible();
        await expect(page.locator(`main a[href="${publicPath(lang, "/help")}"]`)).toBeVisible();
        await expect(page.locator(`main a[href="${publicPath(lang, "/privacy")}"]`)).toBeVisible();
      }
    }
  }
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
