import {expect,test} from "@playwright/test";
import {editorLabels} from "../../lib/documents/editor-labels";
import {documentText} from "../../lib/documents/language";

for(const lang of ["en","fr","es","ar","de"] as const){
  test(`issuer artwork can be replaced and removed independently of the ${lang} invoice mark`,async({page})=>{
    const l=editorLabels(lang);
    const t=documentText(lang);
    await page.goto("/generator?lang="+lang);
    const sheet=page.locator("article.print-sheet");
    const brand=sheet.locator(".print-platform-mark");
    const logo=sheet.locator(".print-company-logo");
    await expect(sheet).toHaveAttribute("data-mode","dark");
    await expect(sheet).toHaveAttribute("dir",lang==="ar"?"rtl":"ltr");
    await expect(brand).toHaveAttribute("href","/brand/fakturas-mark.png");
    await expect(logo).toHaveCount(0);
    await page.getByLabel(t("Business name"),{exact:true}).fill("Orion North");
    await expect(sheet.locator(".print-issuer-initials")).toHaveText("ON");
    await page.locator("summary").filter({hasText:l("settings")}).click();
    const images=await page.evaluate(()=>{
      const canvas=document.createElement("canvas"); canvas.width=400;canvas.height=220;
      const ctx=canvas.getContext("2d")!;
      ctx.fillStyle="#024680";ctx.fillRect(0,0,400,220);
      const jpeg=canvas.toDataURL("image/jpeg").split(",")[1];
      ctx.fillStyle="#a06912";ctx.fillRect(0,0,400,220);
      return {jpeg,png:canvas.toDataURL("image/png").split(",")[1]};
    });
    await page.getByLabel(l("logo"),{exact:true}).setInputFiles({name:"issuer.jpg",mimeType:"image/jpeg",buffer:Buffer.from(images.jpeg,"base64")});
    await expect(logo).toHaveAttribute("href",/^data:image\/png;base64,/);
    await expect(sheet.locator(".print-issuer-initials")).toHaveCount(0);
    const first=await logo.getAttribute("href");
    const replace=page.getByLabel(l("replaceLogo"),{exact:true});
    await replace.setInputFiles({name:"corrupt.jpg",mimeType:"image/jpeg",buffer:Buffer.from(images.png,"base64")});
    await expect(page.getByRole("alert").filter({hasText:l("logoError")})).toBeVisible();
    await expect(logo).toHaveAttribute("href",first!);
    await replace.setInputFiles({name:"issuer.png",mimeType:"image/png",buffer:Buffer.from(images.png,"base64")});
    await expect(logo).not.toHaveAttribute("href",first!);
    await expect(page.getByRole("alert").filter({hasText:l("logoError")})).toHaveCount(0);
    await page.getByRole("button",{name:l("removeLogo"),exact:true}).click();
    await expect(logo).toHaveCount(0);
    await expect(sheet.locator(".print-issuer-initials")).toHaveText("ON");
    await expect(brand).toHaveAttribute("href","/brand/fakturas-mark.png");
    expect(await page.evaluate(()=>localStorage.length)).toBe(0);
  });
}

test("fresh invoices select Signature Dark and explicit modes and other documents retain their appearance",async({page})=>{
  for(const [query,mode] of [["","dark"],["?template=signature&mode=light","light"],["?template=signature&mode=eco","eco"],
    ["?doc=receipt","light"],["?doc=quote","light"],["?template=atelier","light"]]){
    await page.goto("/generator"+query);
    await expect(page.locator(".invoice-paper")).toHaveAttribute("data-mode",mode);
  }
});
