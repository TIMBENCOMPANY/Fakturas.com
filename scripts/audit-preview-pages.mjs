import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const entry = new URL(process.env.FAKTURAS_PREVIEW_ENTRY);
const origin = "https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app";
assert.equal(entry.origin, origin);
const output = path.resolve(".vercel", "page-audit");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
try {
  const access = await browser.newContext();
  await access.request.get(entry.href);
  const state = await access.storageState();
  const sitemap = await access.request.get(origin + "/sitemap.xml");
  assert.equal(sitemap.status(), 200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1].replaceAll("&amp;", "&")));
  assert.ok(urls.length > 0);
  assert.ok(urls.every(url => url.origin === "https://fakturas.com"));
  assert.equal(new Set(urls.map(url => url.href)).size, urls.length);
  await access.close();
  const pages = [...urls.map(url => url.pathname + url.search), ...["en","fr","es","ar","de"].map(lang => "/login?lang=" + lang)];
  const findings = [];
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ storageState: state, viewport: { width, height: width === 390 ? 844 : 900 } });
    const queue = pages.entries();
    await Promise.all(Array.from({length: 3}, async () => {
      const tab = await context.newPage();
      for (const [index, route] of queue) {
        const response = await tab.goto(origin + route, {waitUntil: "load"});
        assert.equal(response?.status(), 200, route);
        await tab.locator("main h1").first().waitFor();
        await tab.evaluate(() => document.fonts.ready);
        const result = await tab.evaluate(() => ({
          lang: document.documentElement.lang, dir: document.documentElement.dir,
          scrollWidth: document.documentElement.scrollWidth,
          canonical: document.querySelector('link[rel="canonical"]')?.href,
          headings: document.querySelectorAll("main h1").length,
        }));
        assert.equal(result.headings, 1, route);
        assert.ok(result.scrollWidth <= width, route + " overflows horizontally");
        if (index < urls.length) assert.equal(result.canonical, urls[index].href, route);
        const url = new URL(route, origin);
        const language = url.searchParams.get("lang") ?? (/^\/(ar|de|es|fr)(?:\/|$)/.exec(url.pathname)?.[1] ?? "en");
        assert.equal(result.lang, language, route);
        assert.equal(result.dir, language === "ar" ? "rtl" : "ltr", route);
        const file = width + "-" + String(index).padStart(3, "0") + ".jpg";
        await tab.screenshot({ path: path.join(output,file), type: "jpeg", quality: 62, animations: "disabled" });
        findings.push({ route, width, file, ...result });
      }
      await tab.close();
    }));
    await context.close();
  }
  findings.sort((a,b) => a.width - b.width || a.file.localeCompare(b.file));
  await writeFile(path.join(output, "results.json"), JSON.stringify(findings, null, 2));
  const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
  const tiles = findings.map(row => '<figure><a href="' + row.file + '"><img loading="lazy" src="' + row.file + '" alt=""></a><figcaption>' + row.width + " · " + escape(row.route) + "</figcaption></figure>").join("");
  await writeFile(path.join(output, "index.html"), '<!doctype html><html lang="en"><meta charset="utf-8"><title>FAKTURAS beta page audit</title><style>body{font:14px system-ui;background:#181818;color:white}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}figure{margin:0}img{width:100%;height:260px;object-fit:contain;background:#090909}</style><h1>Beta page audit</h1><main>' + tiles + "</main></html>");
  console.log(pages.length + " pages passed at both widths; " + findings.length + " screenshots in .vercel/page-audit.");
} finally {
  await browser.close();
}
