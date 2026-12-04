import {expect,test} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the two tool groups and the full-page preview work in the light theme",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/tools");
  await page.getByRole("button",{name:"Light theme"}).click();
  for(const [index,count] of [5,4].entries()) await expect(page.locator(".tool-group").nth(index).locator("article")).toHaveCount(count);
  await page.goto("/templates/atelier");
  await expect(page.getByRole("button",{name:"Light theme"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Full-page preview"}).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  for(const path of ["/","/de/pricing","/ar/help","/tools/vat-calculator","/tools","/generator"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-theme","light");
    const report=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
    expect.soft(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),path).toEqual([]);
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBe(390);
  }
});
