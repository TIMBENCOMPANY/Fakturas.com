import {test,expect} from "@playwright/test";
import {PDFDocument} from "pdf-lib";
import {readFile} from "node:fs/promises";

test("a customized receipt renders its optional details and downloads as a PDF",async({page})=>{
  await page.goto("/generator");
  await page.getByLabel("Document type").selectOption("receipt");
  await expect(page.locator("main h1")).toHaveText("Receipt");
  await page.getByLabel("Business name",{exact:true}).fill("Example Studio");
  await page.getByLabel("Client name",{exact:true}).fill("Example Buyer");
  await page.getByLabel("Description",{exact:true}).fill("Work");
  const currency = page.getByRole("combobox",{name:"Currency",exact:true});
  await expect(currency.locator('option[value="TRY"]')).toContainText("₺");
  await currency.selectOption("GBP");
  await page.getByRole("textbox",{name:/Unit price.*GBP/}).fill("125");
  await page.locator("summary").filter({hasText:"Appearance and payment"}).click();
  const png=await page.evaluate(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=360;canvas.height=180;
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="#f5bb48";ctx.fillRect(0,0,canvas.width,canvas.height);
    return canvas.toDataURL().split(",")[1];
  });
  await page.getByLabel("Company logo",{exact:true}).setInputFiles({name:"logo.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  const paper=page.locator(".invoice-paper");
  await expect(paper.locator(".print-company-logo")).toBeVisible();
  await page.getByLabel("Print mode").selectOption("eco");
  await page.getByLabel("QR destination (HTTPS)").fill("https://example.com/receipt");
  await page.getByLabel("Typed signature").fill("A. Smith");
  await page.getByLabel("Payment details",{exact:true}).fill("Bank transfer received");
  await expect(paper).toHaveAttribute("data-mode","eco");
  await expect(paper.locator("h2")).toHaveText("Receipt");
  await expect(paper.getByRole("img",{name:"QR link"})).toBeVisible();
  await expect(paper).toContainText("A. Smith");
  await expect(paper).toContainText("Bank transfer received");
  const downloaded=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download PDF"}).click();
  const file=await downloaded;
  expect(file.suggestedFilename()).toBe("receipt-draft.pdf");
  expect((await PDFDocument.load(await readFile((await file.path())!))).getSubject()).toBe("Receipt");
});

test("edit history, row ordering and zoom stay inside the anonymous editor",async({page})=>{
  await page.goto("/generator");
  const descriptions=page.getByLabel("Description",{exact:true});
  await descriptions.first().fill("Consulting");
  await page.getByRole("button",{name:"Duplicate 1",exact:true}).click();
  await expect(descriptions).toHaveCount(2);
  await descriptions.nth(1).fill("Implementation");
  await page.getByRole("button",{name:"Move up 2",exact:true}).click();
  await expect(descriptions.first()).toHaveValue("Implementation");
  await page.getByRole("button",{name:"Undo",exact:true}).click();
  await expect(descriptions.first()).toHaveValue("Consulting");
  await page.getByRole("button",{name:"Redo",exact:true}).click();
  await expect(descriptions.first()).toHaveValue("Implementation");
  await page.getByLabel("Preview zoom").selectOption("150");
  expect(await page.locator(".doc-zoom-window").evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
  expect(await page.evaluate(()=>localStorage.length)).toBe(0);
});

test("device copies require an explicit save, restore and delete",async({page})=>{
  await page.goto("/generator");
  const business=page.getByLabel("Business name",{exact:true});
  await business.fill("Local Only Company");
  const local=page.locator("details").filter({has:page.getByText("Local draft",{exact:true})});
  await local.locator("summary").click();
  await local.getByRole("button",{name:"Save on this device"}).click();
  await expect(local.getByRole("status")).toHaveText("Copy saved.");
  await page.reload();
  await expect(business).toHaveValue("");
  await local.locator("summary").click();
  await local.getByRole("button",{name:"Restore copy"}).click();
  await expect(business).toHaveValue("Local Only Company");
  await local.getByRole("button",{name:"Delete saved copy"}).click();
  await expect(local.getByRole("status")).toHaveText("Saved copy deleted.");
  expect(await page.evaluate(()=>localStorage.length)).toBe(0);
});
