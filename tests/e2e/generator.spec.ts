import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";

test("Arabic builder keeps local decimal input exact and exports a French Letter invoice", async ({ page }) => {
  await page.goto("/generator?lang=ar&template=editorial");
  await expect(page.locator("main")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("article")).toHaveAttribute("lang", "ar");
  await page.getByLabel("اسم الشركة", {exact:true}).fill("Studio");
  await page.getByLabel("اسم العميل", {exact:true}).fill("Client");
  await page.getByLabel("الوصف", {exact:true}).fill("Consultation");
  await page.getByLabel("الكمية", {exact:true}).fill("٢٫٥");
  await page.getByRole("textbox", {name:/سعر الوحدة.*USD/}).fill("١٠");
  await page.locator(".editor-language summary").click();
  await page.getByRole("link", {name:"Deutsch"}).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.getByLabel("Unternehmensname")).toHaveValue("Studio");
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByLabel("لغة المستند").selectOption("fr");
  await page.getByLabel("حجم الورق").selectOption("Letter");
  await expect(page.locator("article")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("article h2")).toHaveText("Facture");
  await expect(page.locator(".invoice-totals")).toContainText("25,00");
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل PDF" }).click();
  const pdf = await PDFDocument.load(await readFile((await (await downloaded).path())!));
  expect(pdf.getSubject()).toBe("Facture");
  expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
});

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

test("the public build exposes no session, workspace or private actions", async ({ request }) => {
  for (const path of ["/login", "/onboarding", "/workspace", "/workspace/admin", "/workspace/export",
    "/auth/confirm", "/share/example", "/api/billing/webhook", "/api/billing/paddle", "/dashboard", "/admin"]) {
    for (const method of ["GET", "POST"]) {
      const result = await request.fetch(path, { method, maxRedirects: 0 });
      expect(result.status(), method + " " + path).toBe(404);
      expect(result.headers()["x-robots-tag"]).toContain("noindex");
      expect(result.headers()["set-cookie"]).toBeUndefined();
    }
  }
  const action = await request.post("/generator", { headers: { "next-action": "unavailable" } });
  expect(action.status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/generator");
  expect(sitemap).not.toMatch(/workspace|onboarding|login/);
});

for (const width of [360, 768, 1440]) {
  test(`invoice form is usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/generator");
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map(({ id, nodes }) => [
      id, nodes.map((node) => node.target),
    ])).toEqual([]);
  });
}
