import { expect, test } from "@playwright/test";

test("Localized headings and editor labels render the intended webfont glyphs", async ({page, browserName}) => {
  test.skip(browserName !== "chromium", "Rendered font inspection requires Chromium.");
  const session = await page.context().newCDPSession(page);
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  for (const [path,selector] of [["/ar",".invoice-intro h1"],["/generator?lang=ar",".doc-form label"],["/generator",".doc-form label"],["/fr","h1"],["/de","h1"],["/es","h1"]]) {
    await page.goto(path);
    const arabic = path.endsWith("ar");
    await expect(page.locator("html")).toHaveAttribute("dir",arabic?"rtl":"ltr");
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href","/brand/fakturas-mark.png");
    await expect(page.locator(selector).first()).toBeVisible();
    await page.evaluate(async () => { await document.fonts.ready; });
    const {root} = await session.send("DOM.getDocument");
    const {nodeId} = await session.send("DOM.querySelector",{nodeId:root.nodeId,selector});
    const {fonts} = await session.send("CSS.getPlatformFontsForNode",{nodeId});
    // Chromium on Windows exposes the variable face's base name ("Saira Thin")
    // even when rendering the Medium instance. Verify the selected weight too.
    const label=selector.includes("label");
    if(label) await expect(page.locator(selector).first()).toHaveCSS("font-weight","500");
    const typeface = arabic ? /Tajawal/i : label ? /^Saira( Variable| Thin)?$/i : /Saira Condensed/i;
    expect(fonts.some(font => font.isCustomFont && typeface.test(font.familyName) && font.glyphCount > 0),path).toBe(true);
  }
});
