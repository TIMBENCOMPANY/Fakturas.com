import { expect, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export async function auditOnboarding(page: Page, info: TestInfo) {
  const original = page.viewportSize();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await expect(page.getByLabel("Business name")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("workspace-" + width + "-onboarding.png") });
  }
  if (original) await page.setViewportSize(original);
}

export async function auditPrivatePages(page: Page, documentUrl: string, info: TestInfo) {
  const id = new URL(documentUrl).pathname.split("/").at(-1)!;
  const routes = ["", "/documents", "/documents/new", "/documents/" + id,
    "/clients", "/products", "/schedules", "/schedules/" + id, "/archive", "/settings", "/admin"];
  const original = page.viewportSize();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const [index, route] of routes.entries()) {
      const response = await page.goto("/workspace" + route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("main h1").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
      if (width === 390) {
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        expect(results.violations.map(issue => [issue.id, issue.nodes.map(node => node.target)]), route).toEqual([]);
      }
      await page.screenshot({ path: info.outputPath("workspace-" + width + "-" + index + ".png"), animations: "disabled" });
    }
  }
  if (original) await page.setViewportSize(original);
}
