import assert from "node:assert/strict";
import { request } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { setTimeout as delay } from "node:timers/promises";

const url = new URL(process.env.FAKTURAS_PREVIEW_ENTRY);
assert.equal(url.origin, "https://fakturas-com-git-release-public-tools-only-tim-ben-s-projects.vercel.app");
const client = await request.newContext({ baseURL: url.origin });
try {
  assert.ok((await client.get(url.href)).ok(), "Preview access required");
  for (const route of ["/login", "/workspace", "/auth/confirm", "/share/qa", "/api/billing"]) {
    const response = await client.get(route, {maxRedirects: 0});
    assert.equal(response.status(), 404, route);
    assert.match(response.headers()["cache-control"], /no-store/);
    assert.match(response.headers()["x-robots-tag"], /noindex/);
  }
  const robots = await client.get("/robots.txt");
  assert.match(await robots.text(), /Disallow: \/\s/);
  const seconds = new Date().getUTCSeconds();
  if (seconds > 4) await delay((61 - seconds) * 1000);
  const headers = { Origin: url.origin };
  const draft = {
    kind:"invoice", seller:"Release QA", sellerAddress:"", client:"Synthetic", clientAddress:"",
    email:"", currency:"EUR", date:"2026-11-29", due:"2026-12-29", template:"signature",
    accent:"#F5BB48", notes:"", items:[{description:"Service",quantity:"1",price:"10",discount:"0",vat:"20"}],
  };
  const templates = ["signature","atelier","ledger","studio","editorial","nordic","executive","mono","horizon","blueprint","copper","classic"];
  const languages = ["en","fr","es","ar","de"];
  for (let start = 0; start < templates.length; start += 3) {
    await Promise.all(templates.slice(start, start + 3).map(async (template, index) => {
      const language = languages[(start + index) % languages.length];
      const response = await client.post("/api/document-pdf", { headers, data: {...draft, template, language} });
      assert.equal(response.status(), 200, template + " PDF");
      assert.match(response.headers()["cache-control"], /no-store/);
      assert.equal((await PDFDocument.load(await response.body())).getPageCount(), 1);
    }));
  }
  for (let count = 13; count <= 16; count++) {
    const response = await client.post("/api/document-pdf", { headers, data: {} });
    if (response.status() === 429) {
      const retry = Number(response.headers()["retry-after"]);
      assert.ok(retry >= 1 && retry <= 60);
      console.log("Private routes closed. Twelve PDF layouts rendered across five languages. Shared quota rejected request " + count + " with a bounded Retry-After.");
      break;
    }
    assert.equal(response.status(), 422, "The synthetic empty draft must fail validation");
    assert.ok(count < 16, "The preview exceeded its per-minute PDF allowance");
  }
} finally {
  await client.dispose();
}
