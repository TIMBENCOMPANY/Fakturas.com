import {test,expect} from "@playwright/test";

test("public consent isolates four tool events and drops private values",async({page,context,request})=>{
  const active=(await request.get("/metrics-frame")).ok();
  const hits:string[]=[];
  // This test must run without contacting Google or sending synthetic traffic to GA.
  await context.route(/https:\/\/[^/]*(googletagmanager|google-analytics|analytics\.google)\.com\//,async route=>{
    hits.push(route.request().url());
    await route.fulfill({status:200,contentType:"text/javascript",body:"/* synthetic offline container */"});
  });
  await page.goto("/generator?testprivate=secret");
  await page.getByLabel("Template",{exact:true}).selectOption("ledger");
  expect(hits).toHaveLength(0);
  await expect(page.locator("iframe[src='/metrics-frame']")).toHaveCount(0);
  if (!active) {
    await expect(page.locator(".analytics-choice")).toHaveCount(0);
    return;
  }
  await page.locator(".analytics-choice summary").click();
  await page.getByRole("button",{name:"Allow",exact:true}).click();
  await page.getByLabel("Template",{exact:true}).selectOption("classic");
  await expect.poll(()=>hits.length).toBe(1);
  const frame=page.frames().find(f=>f.url().endsWith("/metrics-frame"))!;
  const names=()=>frame.evaluate(()=>((window as Window & {dataLayer?: {event?:string}[]}).dataLayer ?? []).filter(x=>x.event).map(x=>x.event));
  await expect.poll(names).toContain("template_selected");
  expect(await frame.evaluate(()=>document.referrer)).toBe("");
  expect(await frame.evaluate(()=>{try {return !!parent.document;}catch {return false;}})).toBe(false);
  await page.getByLabel("Business name").fill("Synthetic client secret");
  await page.getByLabel("Client name").fill("Synthetic test name");
  await page.getByLabel("Description",{exact:true}).fill("Synthetic item");
  await page.route("**/api/document-pdf",route=>route.fulfill({status:503,body:"test failure"}));
  await page.getByRole("button",{name:"Download PDF"}).click();
  await expect(page.getByText("test failure")).toBeVisible();
  expect(await names()).not.toContain("pdf_download");
  await page.unroute("**/api/document-pdf");
  await page.route("**/api/document-pdf",route=>route.fulfill({status:200,contentType:"application/pdf",body:"%PDF-1.7 synthetic"}));
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download PDF"}).click();
  await download;
  await expect.poll(names).toEqual(["gtm.js","template_selected","invoice_created","pdf_download"]);
  const repeatDownload=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download PDF"}).click();
  await repeatDownload;
  await expect.poll(names).toEqual(["gtm.js","template_selected","invoice_created","pdf_download","pdf_download"]);
  expect(hits).toHaveLength(1);
  expect(await frame.evaluate(()=>JSON.stringify((window as Window & {dataLayer?:unknown[]}).dataLayer))).not.toMatch(/testprivate|Synthetic client|Synthetic item/);
  await page.goto("/tools/vat-calculator");
  const prior=hits.length;

  await page.locator(".mk-calculator input").first().fill("42");
  await expect.poll(()=>hits.length).toBe(prior+1);
  const calculatorFrame=page.frames().find(f=>f.url().endsWith("/metrics-frame"))!;
  await expect.poll(()=>calculatorFrame.evaluate(()=> ((window as Window & {dataLayer?: {event?:string}[]}).dataLayer ?? []).filter(x=>x.event==="calculator_used").length)).toBe(1);
  await page.locator(".analytics-choice summary").click();
  await page.getByRole("button",{name:"Decline",exact:true}).click();
  await expect(page.locator("iframe[src='/metrics-frame']")).toHaveCount(0);
  await page.reload();
  await page.locator(".mk-calculator input").first().fill("53");
  expect(hits).toHaveLength(prior+1);
});
