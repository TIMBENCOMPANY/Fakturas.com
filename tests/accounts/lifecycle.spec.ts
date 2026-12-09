import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("account forms work in all five languages and reject invalid submissions locally", async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  for (const prefix of ["", "/fr", "/es", "/ar", "/de"]) {
    await page.goto(prefix + "/account/create");
    await expect(page.locator("form input[name=name]")).toBeVisible();
    await expect(page.locator("input[autocomplete=new-password]")).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto(prefix + "/account/sign-in");
    await expect(page.locator("input[autocomplete=current-password]")).toBeVisible();
  }
  const origin = process.env.FAKTURAS_ACCOUNT_ORIGIN!;
  const invalid = { mode: "create", email: "invalid@example.test", name: "Test", type: "business",
    password: "test-local-password", confirmation: "different" };
  expect((await request.post("/account/access", { form: invalid, headers: { origin: "https://example.test" } })).status()).toBe(403);
  const response = await request.post("/account/access", { form: invalid, headers: { origin }, maxRedirects: 0 });
  expect(response.status()).toBe(303);
  expect(response.headers().location).toBe(origin + "/account/create?error=fields");
  expect((await request.get("/workspace")).status()).toBe(404);
});

test("signup, SMTP receipt, email confirmation, session, sign-out and password sign-in", async ({ page, request }) => {
  const mailbox = process.env.FAKTURAS_TEST_MAILBOX ?? "http://127.0.0.1:54324";
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(mailbox)) throw new Error("A loopback Mailpit inbox is required.");
  const email = "account-" + randomUUID() + "@example.test";
  const password = "Local-test-" + randomUUID();
  await page.goto("/account/create");
  await page.getByLabel("Name", { exact: true }).fill("Local test studio");
  await page.getByLabel("Account type").selectOption("business");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await page.goto("/account/session");
  await expect(page).toHaveURL(/\/account\/sign-in$/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("confirm your email");
  let confirmation = "";
  await expect.poll(async () => {
    const results = await request.get(mailbox + "/api/v1/search", { params: { query: "to:" + email } });
    if (!results.ok()) return false;
    const first = (await results.json()).messages?.[0];
    if (!first) return false;
    const message = await (await request.get(mailbox + "/api/v1/message/" + encodeURIComponent(first.ID))).json();
    const html = String(message.HTML);
    confirmation = html.match(/href=["'](http[^"']+)["']/i)?.[1]?.replaceAll("&amp;", "&") ?? "";
    return Boolean(confirmation);
  }, { timeout: 30000 }).toBe(true);
  const link = new URL(confirmation);
  expect(link.hostname).toBe("127.0.0.1");
  expect(link.protocol).toBe("http:");
  await page.goto(confirmation);
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await expect(page.getByText("Local test studio")).toBeVisible();
  await page.reload();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/account/session");
  await expect(page).toHaveURL(/\/account\/sign-in$/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await expect(page.getByText("Business", { exact: true })).toBeVisible();
});
