import { expect, test } from "@playwright/test";

test("the free-tools release keeps trust lookups private and disabled", async ({ request }) => {
  const result = await request.post("/verify/check", { data: {} });
  expect(result.status()).toBe(404);
  expect(result.headers()["x-robots-tag"]).toContain("noindex");
  expect(result.headers()["cache-control"]).toContain("no-store");
  expect((await request.get("/verify")).status()).toBe(404);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/verify");
});
