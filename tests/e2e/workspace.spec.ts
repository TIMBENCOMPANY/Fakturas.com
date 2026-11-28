import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("sign in, issue, collect, archive and export a workspace invoice", async ({
  page,
  request,
}) => {
  test.skip(
    process.env.FAKTURAS_LOCAL_STACK !== "1",
    "Requires a disposable local Supabase stack with captured mail.",
  );
  test.setTimeout(120_000);
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  const email = "workspace-" + randomUUID() + "@example.test";
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send sign-in email" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your inbox" }),
  ).toBeVisible();
  const mailbox = "http://127.0.0.1:54324/api/v1";
  let otp = "";
  await expect
    .poll(
      async () => {
        const inbox = await request.get(mailbox + "/search", {
          params: { query: "to:" + email },
        });
        if (!inbox.ok()) return false;
        const messages = (await inbox.json()) as {
          messages?: { ID: string }[];
        };
        const id = messages.messages?.[0]?.ID;
        if (!id) return false;
        const response = await request.get(mailbox + "/message/" + id);
        const message = (await response.json()) as { Text: string };
        otp = message.Text.match(/\b\d{6}\b/)?.[0] ?? "";
        return Boolean(otp);
      },
      { timeout: 30000 },
    )
    .toBe(true);
  await page.getByLabel("One-time code").fill(otp);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByLabel("Business name").fill("QA Studio");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Revenue dashboard" }),
  ).toBeVisible();

  await page.goto("/workspace/clients");
  await page.getByLabel("Client or company name").fill("QA Buyer");
  await page.getByLabel("Email", { exact: true }).fill("buyer@example.test");
  await page.getByRole("button", { name: "Add client" }).click();
  await expect(page.getByRole("heading", { name: "QA Buyer" })).toBeVisible();

  await page.goto("/workspace/products");
  await page.getByLabel("Product or service name").fill("Design session");
  await page.getByLabel("Unit price").fill("125");
  await page.getByLabel("VAT rate (%)").fill("20");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(
    page.getByRole("heading", { name: "Design session" }),
  ).toBeVisible();

  await page.goto("/workspace/documents/new");
  await page
    .getByLabel("Use a saved client")
    .selectOption({ label: "QA Buyer" });
  await page
    .getByLabel("Add product or service")
    .selectOption({ label: "Design session" });
  await page.getByRole("button", { name: "Issue invoice" }).click();
  await expect(
    page.getByRole("heading", { name: "INV-00001", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark paid" }).click();
  await expect(page.getByText("Status · paid")).toBeVisible();
  const issuedUrl = page.url();
  await page.getByRole("link", { name: "Repeat invoice" }).click();
  await expect(page.getByLabel("Client name", { exact: true })).toHaveValue(
    "QA Buyer",
  );
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue(
    "Design session",
  );
  await page.goto(issuedUrl);
  await page.getByRole("link", { name: "Archive PDF" }).click();
  await page
    .getByRole("button", { name: "Save PDF to private archive" })
    .click();
  await expect(
    page.getByRole("link", { name: "Download INV-00001" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Create 10-minute download link" })
    .click();
  const input = page.getByLabel("Shareable download link");
  await expect(input).toBeVisible();
  const url = new URL(await input.inputValue());
  expect(url.origin).toBe("http://127.0.0.1:54321");
  const pdf = await request.get(url.toString());
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

  const exported = await page.request.get("/workspace/export");
  expect(exported.ok()).toBe(true);
  expect(await exported.json()).toMatchObject({
    business: { name: "QA Studio" },
    clients: [{ name: "QA Buyer" }],
    products: [{ name: "Design session" }],
    documents: [{ number: "INV-00001", total_minor: 15000, status: "paid" }],
  });
  await page.goto("/workspace");
  await expect(page.getByText("$150.00", { exact: true })).toBeVisible();
});
