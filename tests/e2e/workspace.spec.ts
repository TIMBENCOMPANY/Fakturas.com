import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import type { APIRequestContext } from "@playwright/test";
import { auditOnboarding, auditPrivatePages } from "./private-pages";

test.use({ actionTimeout: 15_000 });

test("a viewer reads workspace records and an editor can maintain the directory", async ({ page, request }) => {
  test.skip(process.env.FAKTURAS_LOCAL_STACK !== "1", "Requires disposable Supabase and mail capture.");
  test.setTimeout(90000);
  const api = "http://127.0.0.1:54321";
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe(api);
  const config = JSON.parse(execFileSync("supabase", ["status", "-o", "json"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }));
  expect(config.API_URL).toBe(api);
  const fixtures = createClient(api, config.SERVICE_ROLE_KEY || config.SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = "member-" + randomUUID() + "@example.test";
  const [owner, member] = await Promise.all([
    fixtures.auth.admin.createUser({email: "owner-" + randomUUID() + "@example.test", email_confirm: true}),
    fixtures.auth.admin.createUser({email, email_confirm: true}),
  ]);
  expect(owner.error).toBeNull();
  expect(member.error).toBeNull();
  const id = randomUUID();
  expect((await fixtures.from("workspaces").insert({id, owner_id: owner.data.user!.id, name: "Member studio"})).error).toBeNull();
  expect((await fixtures.from("workspace_members").insert({
    workspace_id: id, user_id: member.data.user!.id, role: "viewer",
  })).error).toBeNull();
  expect((await fixtures.from("clients").insert({workspace_id: id, name: "Member client"})).error).toBeNull();
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", {name: "Send sign-in email"}).click();
  const message = await capturedSignInMail(request, email);
  const token = message.Text.match(/\b\d{6}\b/)?.[0];
  if (!token) throw Error("No sign-in code in disposable mailbox.");
  await page.getByLabel("One-time code").fill(token);
  await page.getByRole("button", {name: "Sign in", exact: true}).click();
  await expect(page.getByRole("heading", {name: "Revenue dashboard"})).toBeVisible();
  await expect(page.getByRole("link", {name: "Create invoice"})).toHaveCount(0);
  await expect(page.getByRole("link", {name: "Administration"})).toHaveCount(0);
  await page.goto("/workspace/clients");
  await expect(page.getByRole("heading", {name: "Member client"})).toBeVisible();
  await expect(page.getByRole("button", {name: "Add client"})).toHaveCount(0);
  await page.goto("/workspace/documents/new");
  await expect(page.getByText("Editing permission is required to issue documents.")).toBeVisible();
  expect((await page.request.get("/workspace/export")).status()).toBe(403);
  await page.goto("/workspace/admin");
  await expect(page.getByRole("heading", {name: "Activity log"})).toHaveCount(0);
  expect((await fixtures.from("workspace_members").update({role: "editor"})
    .eq("workspace_id", id).eq("user_id", member.data.user!.id)).error).toBeNull();
  await page.goto("/workspace/clients");
  await page.getByRole("textbox", {name: "Client or company name", exact: true}).fill("Editor-added client");
  await page.getByRole("button", {name: "Add client"}).click();
  await expect(page.getByRole("heading", {name: "Editor-added client"})).toBeVisible();
  await page.goto("/workspace/settings");
  await expect(page.getByRole("button", {name: "Save business profile"})).toHaveCount(0);
  expect((await page.request.get("/workspace/export")).status()).toBe(403);
});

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
  await auditOnboarding(page, test.info());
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
