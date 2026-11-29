import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const entry = new URL(process.env.FAKTURAS_PREVIEW_ENTRY);
assert.equal(entry.origin, "https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app");
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
try {
  const access = await browser.newContext();
  await access.request.get(entry.href);
  const storageState = await access.storageState();
  await access.close();
  const samples = { ar: [], de: [] };
  for (let round = 0; round < 5; round++) {
    for (const locale of (round % 2 ? ["de", "ar"] : ["ar", "de"])) {
      const context = await browser.newContext({ storageState, viewport: { width: 390, height: 844 }, isMobile: true });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 80, downloadThroughput: 200000, uploadThroughput: 90000 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.addInitScript(() => {
        window.paintSample = { lcp: 0, cls: 0, element: "" };
        new PerformanceObserver(list => {
          for (const value of list.getEntries()) Object.assign(window.paintSample, { lcp: value.startTime, element: value.element?.tagName });
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver(list => {
          for (const value of list.getEntries()) if (!value.hadRecentInput) window.paintSample.cls += value.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(entry.origin + "/" + locale, {waitUntil: "networkidle"});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => window.paintSample.lcp > 0);
      const sample = await page.evaluate(() => ({
        ...window.paintSample, lang: document.documentElement.lang, width: document.documentElement.scrollWidth,
        ttfb: Math.round(performance.getEntriesByType("navigation")[0].responseStart),
        fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
        htmlEnd: Math.round(performance.getEntriesByType("navigation")[0].responseEnd),
        cssEnd: Math.round(Math.max(0,...performance.getEntriesByType("resource").filter(e => e.name.includes(".css")).map(e => e.responseEnd))),
        fontBytes: performance.getEntriesByType("resource").filter(e => e.name.includes(".woff")).reduce((sum, e) => sum + e.transferSize, 0),
      }));
      assert.equal(sample.lang, locale);
      assert.equal(sample.width, 390);
      samples[locale].push(sample.lcp);
      console.log(JSON.stringify({ round: round + 1, ...sample }));
      await context.close();
    }
  }
  for (const [locale, times] of Object.entries(samples)) {
    const sorted = times.toSorted((a, b) => a - b);
    console.log(JSON.stringify({ locale, median: sorted[2], p75: sorted[3], max: sorted[4], targetMs: 2500 }));
  }
} finally {
  await browser.close();
}
