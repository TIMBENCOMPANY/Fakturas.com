import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

// Supply the branch URL or its Vercel-protected sharing link through the environment.
const entry = new URL(process.env.FAKTURAS_PREVIEW_ENTRY);
const branch = "https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app";
assert.equal(entry.origin, branch, "This check is restricted to the FAKTURAS beta branch.");
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try {
  const context = await browser.newContext({viewport:{width:390,height:844}});
  const page = await context.newPage();
  await page.goto(entry.href, {waitUntil:"domcontentloaded"});
  await page.goto(branch+"/generator");
  await page.getByRole("heading",{name:"Invoice generator",exact:true}).waitFor();
  const templates = await page.getByLabel("Template",{exact:true}).locator("option").evaluateAll(options=>options.map(o=>o.value));
  assert.equal(new Set(templates).size,12);
  for (const template of templates) {
    const snapshot = {kind:"invoice",seller:"Beta QA",sellerAddress:"",client:"Example",clientAddress:"",email:"",currency:"EUR",date:"2026-11-29",due:"2026-12-29",template,accent:"#F5BB48",notes:"Synthetic preview check",items:[{description:"Consultation",quantity:"2.5",price:"19.99",discount:"10",vat:"20"}]};
    const response = await context.request.post(branch+"/api/document-pdf",{headers:{Origin:branch},data:snapshot});
    assert.equal(response.status(),200,template+" PDF status");
    assert.match(response.headers()["content-type"],/application\/pdf/);
    const pdf = await PDFDocument.load(await response.body());
    assert.equal(pdf.getPageCount(),1);
    await response.dispose();
  }
  await page.goto(branch+"/workspace");
  await page.getByRole("button",{name:"Send sign-in email"}).waitFor();
  assert.equal(new URL(page.url()).pathname,"/login");
  const crawl = await context.request.get(branch+"/robots.txt");
  assert.match(await crawl.text(),/Disallow: \/\s/);
  console.log("Passed: 12 hosted template PDF downloads, workspace sign-in boundary, preview crawler exclusion.");
} finally {
  await browser.close();
}
