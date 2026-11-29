import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import { auditPrivatePages } from "./private-pages";

test.use({ actionTimeout: 15_000 });

async function capturedSignInMail(request: APIRequestContext, email: string) {
  const mailbox = "http://127.0.0.1:54324/api/v1";
  let message: { Text: string; HTML: string } | undefined;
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
        if (!response.ok()) return false;
        message = await response.json();
        return Boolean(message?.Text);
      },
      { timeout: 30000 },
    )
    .toBe(true);
  return message!;
}

test("sign in, issue, collect, archive and export a workspace invoice", async ({
  page,
  request,
}) => {
  test.skip(
    process.env.FAKTURAS_LOCAL_STACK !== "1",
    "Requires a disposable local Supabase stack with captured mail.",
  );
  test.setTimeout(240_000);
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  const email = "workspace-" + randomUUID() + "@example.test";
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send sign-in email" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your inbox" }),
  ).toBeVisible();
  const message = await capturedSignInMail(request, email);
  const otp = message.Text.match(/\b\d{6}\b/)?.[0];
  if (!otp) throw new Error("The sign-in email did not contain a code.");
  await page.getByLabel("One-time code").fill(otp);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByLabel("Business name").fill("QA Studio");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Revenue dashboard" }),
  ).toBeVisible();
  const sessionCookies = (await page.context().cookies()).filter((c) =>
    /^sb-.+-auth-token(?:\.\d+)?$/.test(c.name),
  );
  expect(sessionCookies.length).toBeGreaterThan(0);
  expect(
    sessionCookies.every((c) => c.httpOnly && c.secure && c.sameSite === "Lax"),
  ).toBe(true);

  await page.goto("/workspace/clients");
  await expect(page).toHaveTitle(/Clients/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to workspace content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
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
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "QA Buyer · invoice draft" }).click();
  await expect(page.getByLabel("Client name", { exact: true })).toHaveValue(
    "QA Buyer",
  );
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue("");
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page
    .getByLabel("Add product or service")
    .selectOption({ label: "Design session" });
  await expect(page.getByLabel("Quantity", { exact: true }).first()).toHaveValue("2");
  await expect(page.getByLabel("Description", { exact: true }).nth(1)).toHaveValue("Design session");
  await page.getByRole("button", { name: "Remove item 1", exact: true }).click();
  await page.getByRole("button", { name: "Issue invoice" }).click();
  await expect(
    page.getByRole("heading", { name: "INV-00001", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark paid" }).click();
  await expect(page.getByText("Status · paid")).toBeVisible();
  const issuedUrl = page.url();
  await page
    .getByRole("link", { name: "Monthly schedule and reminders" })
    .click();
  await expect(page.getByText(/QA Buyer · \$150\.00/)).toBeVisible();
  await page.getByLabel("Next monthly issue date").fill("2099-01-31");
  await page.getByLabel("Payment reminder delay in days").fill("2");
  await page.getByRole("button", { name: "Save schedule" }).click();
  await expect(page.getByRole("status")).toHaveText("Schedule saved.");
  await page.getByRole("link", { name: "← Invoice schedules" }).click();
  await expect(
    page.getByText("Monthly invoice · Scheduled · 2099-01-31"),
  ).toBeVisible();
  await page.getByRole("link", { name: "INV-00001 · QA Buyer" }).click();
  await page.getByRole("link", { name: "View source invoice" }).click();
  await page.getByRole("button", { name: "Create sharing link" }).click();
  const shareField = page.getByLabel("Share PDF");
  await expect(shareField).toBeVisible();
  const shareUrl = await shareField.inputValue();
  expect((await request.get(shareUrl)).ok()).toBe(true);
  await page.getByRole("button", { name: "Revoke link" }).click();
  await expect(page.getByText("Sharing revoked.")).toBeVisible();
  expect((await request.get(shareUrl)).status()).toBe(404);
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
  await expect(page.locator(".ws-stat")).toHaveText("$150.00");

  await page.goto("/workspace/documents/new?kind=quote");
  await page
    .getByLabel("Use a saved client")
    .selectOption({ label: "QA Buyer" });
  await page
    .getByLabel("Add product or service")
    .selectOption({ label: "Design session" });
  await page.getByRole("button", { name: "Issue quote" }).click();
  await page.getByRole("button", { name: "Mark accepted" }).click();
  await expect(page.getByText("Status · accepted")).toBeVisible();
  await page.getByRole("link", { name: "Create invoice from quote" }).click();
  await expect(page.getByLabel("Client name", { exact: true })).toHaveValue(
    "QA Buyer",
  );
  await page.getByRole("button", { name: "Issue invoice" }).click();
  await expect(
    page.getByRole("heading", { name: "INV-00002", exact: true }),
  ).toBeVisible();

  await page.goto("/workspace/settings");
  await page.getByLabel("Registered address").fill("Suite 30, QA Studio");
  await page.getByRole("button", { name: "Save business profile" }).click();
  await expect(page.getByText("Changes saved.", { exact: true })).toBeVisible();
  await page.getByLabel("Formatting language").selectOption("ar");
  await page.getByRole("button", {name: "Save business profile"}).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", {name: "إعدادات النشاط التجاري"})).toBeVisible();
  await page.goto("/workspace/documents");
  await page.getByLabel("الحالة", {exact: true}).selectOption("paid");
  await page.getByRole("button", {name: "تطبيق المرشح"}).click();
  await expect(page.getByRole("link", {name: "INV-00001 · QA Buyer"})).toBeVisible();
  await expect(page.getByRole("link", {name: "INV-00002 · QA Buyer"})).toHaveCount(0);
  await page.goto("/workspace/settings");
  await page.getByLabel("لغة مساحة العمل").selectOption("en");
  await page.getByRole("button", {name: "حفظ الملف التجاري"}).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.goto("/workspace/admin");
  await expect(
    page.getByRole("heading", { name: "Activity log" }),
  ).toBeVisible();
  await expect(page.getByText("documents · INSERT").first()).toBeVisible();
  await auditPrivatePages(page, issuedUrl, test.info());

  await page.goto("/workspace/archive");
  await page.getByText("Remove archived copy", { exact: true }).click();
  await page
    .getByRole("checkbox", { name: "Confirm removal of this PDF copy" })
    .check();
  await page.getByRole("button", { name: "Remove PDF" }).click();
  await expect(page.getByText("No archived PDFs on this page.")).toBeVisible();
  expect((await request.get(url.toString())).ok()).toBe(false);
  await page.goto("/workspace/settings");
  await page.getByText("Delete workspace", { exact: true }).click();
  await page.getByLabel("Enter “QA Studio” to confirm").fill("QA Studio");
  await page
    .getByRole("button", { name: "Permanently delete workspace" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Create your workspace" }),
  ).toBeVisible();
  await page.locator("summary").filter({hasText: /^Delete my account$/}).click();
  await page.getByLabel("Confirm your account email").fill(email);
  await page
    .getByRole("checkbox", { name: "Permanently erase my account" })
    .check();
  await page.locator("details[open] form").getByRole("button", { name: "Delete my account", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your workspace" }),
  ).toBeVisible();
});

test("complete email-link PKCE in the initiating browser", async ({
  page,
  request,
}) => {
  test.skip(
    process.env.FAKTURAS_LOCAL_STACK !== "1",
    "Requires local mail capture.",
  );
  test.setTimeout(60000);
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  const email = "link-" + randomUUID() + "@example.test";
  await page.goto("/login?lang=fr");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Envoyer le lien de connexion" }).click();
  await expect(
    page.getByRole("heading", { name: "Consultez votre boîte de réception" }),
  ).toBeVisible();
  const mail = await capturedSignInMail(request, email);
  const link = mail.HTML.match(/href=["']([^"']+)["']/i)?.[1];
  if (!link)
    throw Error("The captured email did not contain a verification link.");
  const confirmation = new URL(link.replaceAll("&amp;", "&"));
  expect(confirmation.origin).toBe("http://127.0.0.1:54321");
  expect(confirmation.searchParams.get("redirect_to")).toBe(
    "http://127.0.0.1:4187/auth/confirm",
  );
  await page.goto(confirmation.href);
  await expect(
    page.getByRole("heading", { name: "Créez votre espace de travail" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByLabel("Langue")).toHaveValue("fr");
  await page.getByLabel("Nom de l’entreprise").fill("Atelier QA");
  await page.getByRole("button", { name: "Créer l’espace de travail" }).click();
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});
