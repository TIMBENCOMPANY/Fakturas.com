import { expect, test } from "@playwright/test";

test("anonymous draft fields leave the browser only for a PDF export and are discarded on reload", async ({ page, context }) => {
  const marker = "Anonymous QA 7421";
  const payloadDestinations: string[] = [];
  page.on("request", req => {
    if (req.url().includes(encodeURIComponent(marker)) || req.postData()?.includes(marker))
      payloadDestinations.push(req.method() + " " + req.url());
  });
  const navigation = await page.goto("/generator");
  expect(navigation?.headers()["content-security-policy"]).toContain("connect-src 'self'");
  await page.getByLabel("Business name", {exact:true}).fill(marker);
  await page.getByLabel("Client name", {exact:true}).fill("QA client");
  await page.getByLabel("Description", {exact:true}).fill("Example service");
  await page.getByLabel("Unit price").fill("20");
  expect(payloadDestinations).toEqual([]);
  const response = page.waitForResponse(res => new URL(res.url()).pathname === "/api/document-pdf");
  await page.getByRole("button", {name:"Download PDF"}).click();
  const pdf = await response;
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["cache-control"]).toContain("no-store");
  expect(pdf.headers()["set-cookie"]).toBeUndefined();
  expect(payloadDestinations).toEqual(["POST " + new URL("/api/document-pdf", page.url()).href]);
  expect(await page.evaluate(() => [JSON.stringify(localStorage), JSON.stringify(sessionStorage)]))
    .toEqual(["{}", "{}"]);
  expect((await context.cookies()).filter(cookie => cookie.name.startsWith("sb-"))).toHaveLength(0);
  await page.reload();
  await expect(page.getByLabel("Business name", {exact:true})).toHaveValue("");
});
