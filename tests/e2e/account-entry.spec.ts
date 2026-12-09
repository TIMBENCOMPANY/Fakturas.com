import { expect, test } from "@playwright/test";
import { accountPaths, accountText } from "../../lib/i18n/account-entry";
import { productPath, publicLanguages, publicPath } from "../../lib/i18n/public-site";

test("account entry points explain access in each language without accepting credentials", async ({page,request}) => {
  for (const locale of publicLanguages) {
    for (const path of accountPaths) {
      const c = accountText[locale];
      const response = await page.goto(publicPath(locale,path));
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading",{level:1})).toHaveText(path === "/account/create" ? c.create : c.signIn);
      const entry = page.locator(".mk-account-entry");
      await expect(entry.getByRole("link",{name:c.action})).toHaveAttribute("href",productPath(locale,"/generator"));
      await expect(entry.locator("input,form")).toHaveCount(0);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content",/noindex/);
    }
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("/account/");
  for (const path of ["/account/unknown","/workspace/invoices","/workspace/quotes","/workspace/payments","/workspace/balances"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  for (const path of ["/account/local/create", "/account/session", "/account/confirm?code=unused"]) {
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(404);
  }
  expect((await request.post("/account/access", { form: { mode: "sign-in" } })).status()).toBe(404);
});
