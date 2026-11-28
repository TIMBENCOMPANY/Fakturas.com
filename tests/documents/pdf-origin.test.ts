import { it, expect } from "vitest";
import { POST } from "@/app/api/document-pdf/route";
import { emptyDraft, emptyItem } from "@/lib/documents/model";

const body = JSON.stringify({
  ...emptyDraft(),
  seller: "Studio",
  client: "Acme",
  items: [{ ...emptyItem(), description: "Consultation" }],
});

function submit(origin: string, site = "same-origin") {
  return POST(
    new Request("http://localhost:3000/api/document-pdf", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3199",
        origin,
        "sec-fetch-site": site,
        "content-type": "application/json",
      },
      body,
    }),
  );
}

it("returns a PDF when the browser and Host match across a proxy", async () => {
  const response = await submit("http://127.0.0.1:3199");
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/pdf");
});

it("rejects unrelated, invalid and cross-site origins", async () => {
  for (const origin of [
    "https://elsewhere.test",
    "null",
    "ftp://127.0.0.1:3199",
    "http://127.0.0.1:3000",
  ]) {
    expect((await submit(origin)).status).toBe(403);
  }
  expect((await submit("http://127.0.0.1:3199", "cross-site")).status).toBe(
    403,
  );
});
