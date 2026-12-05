import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { aboutStory } from "../../lib/i18n/about-story";
import { contactFormCopy } from "../../lib/i18n/contact-form";
import { productPath, publicLanguages, publicPath } from "../../lib/i18n/public-site";

for (const locale of publicLanguages) {
  test(`About and Contact serve localized content and honest contact options in ${locale}`, async ({page}) => {
    const direction = locale === "ar" ? "rtl" : "ltr";
    await page.goto(publicPath(locale,"/about"));
    const about = page.locator(".about-story");
    await expect(page.locator("html")).toHaveAttribute("lang",locale);
    await expect(page.locator("html")).toHaveAttribute("dir",direction);
    await expect(about.getByRole("heading",{level:1})).toHaveCount(1);
    const story = aboutStory[locale];
    const sections = {"who-we-are":story.who[0],mission:story.mission[0],vision:story.vision[0],
      offer:story.offer[0],audience:story.audience,global:story.global[0],privacy:story.privacy[0],future:story.future[0]};
    for (const [section,title] of Object.entries(sections)) {
      await expect(about.locator(`#${section}`).getByRole("heading",{level:2,name:title,exact:true})).toBeVisible();
    }
    await expect(about.locator(".about-concept figcaption")).toHaveText(aboutStory[locale].caption);
    await expect.poll(() => about.locator(".about-concept img").evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(about.locator("#audience h3")).toHaveCount(3);
    await expect(about.locator(`a[href="${productPath(locale,"/generator")}"]`).first()).toBeVisible();
    await expect(about.locator(`a[href="${publicPath(locale,"/templates/signature")}"]`).first()).toBeVisible();
    await page.goto(publicPath(locale,"/contact"));
    const contact = page.locator(".contact-editorial");
    await expect(page.locator("html")).toHaveAttribute("lang",locale);
    await expect(page.locator("html")).toHaveAttribute("dir",direction);
    await expect(contact.getByRole("heading",{level:1})).toHaveCount(1);
    await expect(contact.locator("#contact-delivery")).toBeVisible();
    const form = contactFormCopy[locale];
    await expect(contact.locator("#contact-delivery")).toContainText(form.notice);
    await expect(contact.getByRole("button",{name:form.send})).toBeDisabled();
    await expect(contact.locator('a[href="mailto:contact@fakturas.com"]')).toBeVisible();
    await expect(contact.locator('a[href="https://github.com/TIMBENCOMPANY/fakturas-status/actions"]')).toBeVisible();
    for (const field of ["name","email","subject","message"] as const) {
      await expect(contact.locator("#contact-"+field)).toHaveAccessibleName(form[field]);
    }
  });
}

test("the contact draft validates locally and never submits or persists typed details", async ({page}) => {
  const marker = "fakturas-privacy-check-824";
  await page.goto("/contact");
  const initial = page.url();
  const disclosures: string[] = [];
  page.on("request", request => {
    if (request.url().includes(marker) || request.postData()?.includes(marker) || request.method() === "POST") {
      disclosures.push(request.method());
    }
  });
  const contact = page.locator(".contact-editorial");
  const email = contact.locator("#contact-email");
  await contact.locator("#contact-name").fill(marker);
  await email.fill("invalid-address");
  await email.blur();
  await expect(email).toHaveAttribute("aria-invalid","true");
  await expect(email).toHaveAccessibleDescription(/\S/);
  await email.fill(marker+"@example.invalid");
  await email.blur();
  await expect(email).not.toHaveAttribute("aria-invalid","true");
  await contact.locator("#contact-subject").fill(marker);
  await contact.locator("#contact-message").fill(marker+" synthetic question");
  await contact.locator("#contact-subject").press("Enter");
  await expect(contact.getByRole("button")).toBeDisabled();
  await expect(page).toHaveURL(initial);
  expect(await page.evaluate(() => [JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie].join(" "))).not.toContain(marker);
  await page.reload();
  await expect(contact.locator("#contact-message")).toHaveValue("");
  expect(disclosures).toEqual([]);
});

for (const locale of ["de","ar"] as const) {
  test(`editorial pages fit a mobile screen and pass accessibility checks in ${locale}`, async ({page}) => {
    await page.setViewportSize({width:360,height:800});
    for (const path of ["/about","/contact"]) {
      await page.goto(publicPath(locale,path));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      const {violations} = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
      expect(violations,path).toEqual([]);
    }
  });
}
