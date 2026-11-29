import assert from "node:assert/strict";
import { request } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { setTimeout as delay } from "node:timers/promises";

const url = new URL(process.env.FAKTURAS_PREVIEW_ENTRY);
const allowed = [
  "https://fakturas-com-git-release-controlled-p-cc2563-tim-ben-s-projects.vercel.app",
  "https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app",
];
assert.ok(allowed.includes(url.origin), "This bounded test requires a FAKTURAS preview.");
const client = await request.newContext({ baseURL: url.origin });
try {
  assert.ok((await client.get(url.href)).ok(), "Preview access required");
  const seconds = new Date().getUTCSeconds();
  if (seconds > 30) await delay((61 - seconds) * 1000);
  const headers = { Origin: url.origin };
  const draft = {
    kind:"invoice", seller:"Release QA", sellerAddress:"", client:"Synthetic", clientAddress:"",
    email:"", currency:"EUR", date:"2026-11-29", due:"2026-12-29", template:"signature",
    accent:"#F5BB48", notes:"", items:[{description:"Service",quantity:"1",price:"10",discount:"0",vat:"20"}],
  };
  const first = await client.post("/api/document-pdf", { headers, data: draft });
  assert.equal(first.status(), 200, "A normal preview invoice must render");
  assert.equal((await PDFDocument.load(await first.body())).getPageCount(), 1);
  for (let count = 2; count <= 16; count++) {
    const response = await client.post("/api/document-pdf", { headers, data: {} });
    if (response.status() === 429) {
      const retry = Number(response.headers()["retry-after"]);
      assert.ok(retry >= 1 && retry <= 60);
      console.log("Hosted PDF rendered. Shared quota rejected request " + count + " with a bounded Retry-After.");
      break;
    }
    assert.equal(response.status(), 422, "The synthetic empty draft must fail validation");
    assert.ok(count < 16, "The preview exceeded its per-minute PDF allowance");
  }
} finally {
  await client.dispose();
}
