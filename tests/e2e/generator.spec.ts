import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";

test("an invoice with a discount and VAT downloads as a readable PDF", async ({
  page,
}) => {
  await page.goto("/generator");
  await page.getByLabel("Business name").fill("Sample Studio");
  await page.getByLabel("Client name").fill("Example Client");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Design consultation");
  await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Unit price").fill("100");
  await page.getByLabel("Discount %").fill("10");
  await page.getByLabel("VAT %").fill("20");
  await expect(page.locator("aside")).toContainText("216.00");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const download = await downloadPromise;
  const pdf = await PDFDocument.load(await readFile((await download.path())!));
  expect(pdf.getPageCount()).toBe(1);
});

test("private workspace requires sign-in and excludes indexing", async ({
  page,
  request,
}) => {
  await page.goto("/workspace");
  await expect(page).toHaveURL(/\/login/);
  expect(
    (await request.get("/workspace", { maxRedirects: 0 })).headers()[
      "x-robots-tag"
    ],
  ).toContain("noindex");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/generator");
  expect(sitemap).not.toMatch(/workspace|onboarding|login/);
});

for (const width of [360, 768, 1440]) {
  test(`invoice form and sign-in are usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/generator", "/login"]) {
      await page.goto(route);
      await expect(page.locator("main h1")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        results.violations.map(({ id, nodes }) => [
          id,
          nodes.map((node) => node.target),
        ]),
        route,
      ).toEqual([]);
    }
  });
}
