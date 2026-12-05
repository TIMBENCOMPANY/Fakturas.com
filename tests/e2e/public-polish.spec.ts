import {expect,test} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the public shell stays dark with a legacy preference and keeps its mobile links accessible",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>sessionStorage.setItem("fakturas.appearance","light"));
  await page.emulateMedia({colorScheme:"light"});
  await page.goto("/tools");
  const menu=page.locator(".mk-mobile-menu");
  await menu.locator("summary").click();
  await expect(menu.getByRole("link",{name:"Sign in",exact:true})).toHaveAttribute("href","/account/sign-in");
  await expect(menu.getByRole("link",{name:"Create account",exact:true})).toHaveAttribute("href","/account/create");
  await expect(menu.getByRole("link",{name:"Invoice generator",exact:true})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("open","");
  for(const [index,count] of [5,4].entries()) await expect(page.locator(".tool-group").nth(index).locator("article")).toHaveCount(count);
  await page.goto("/templates/atelier");
  await expect(page.getByRole("button",{name:"Light theme"})).toHaveCount(0);
  await page.getByRole("button",{name:"Full-page preview"}).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  for(const path of ["/","/de/pricing","/ar/help","/tools/vat-calculator","/tools","/generator"]) {
    await page.goto(path);
    await expect(page.locator(".mk,.doc-public").first()).toHaveCSS("color-scheme","dark");
    const report=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
    expect.soft(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),path).toEqual([]);
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBe(390);
  }
});
