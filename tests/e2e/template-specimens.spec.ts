import { expect, test } from "@playwright/test";
import { templates } from "../../lib/documents/templates";
import { publicLanguages } from "../../lib/i18n/public-site";

test("each localized paper mode has a published PDF specimen",async({request})=>{
  for(const lang of publicLanguages) {
    for(const template of templates) {
      const results=await Promise.all(["light","dark","eco"].map(mode=>
        request.head(`/templates/samples/${lang}/${template.id}-${mode}.webp`)
      ));
      for(const response of results){
        expect(response.status(),response.url()).toBe(200);
        expect(response.headers()["content-type"]).toMatch(/image\/webp/);
        await response.dispose();
      }
    }
  }
});

test("the specimen, full-page viewer and invoice builder use the selected print mode",async({page})=>{
  await page.goto("/templates/atelier");
  for(const mode of ["dark","eco","light"]){
    await page.locator(`[data-preview-mode="${mode}"]`).check();
    const sheet=page.locator("main figure img").first();
    await expect(sheet).toHaveAttribute("src",`/templates/samples/en/atelier-${mode}.webp`);
    await page.getByRole("button",{name:"Full-page preview"}).click();
    await expect(page.getByRole("dialog").locator("img")).toHaveAttribute("src",await sheet.getAttribute("src") as string);
    await page.keyboard.press("Escape");
  }
  await page.locator('[data-preview-mode="eco"]').check();
  await page.locator("[data-select-template]").click();
  await expect(page.locator(".invoice-paper").first()).toHaveAttribute("data-mode","eco");
});
