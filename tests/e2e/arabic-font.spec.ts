import { expect, test } from "@playwright/test";

test("Arabic headings and editor labels use the bundled Plex Arabic glyphs", async ({page, browserName}) => {
  test.skip(browserName !== "chromium", "Rendered font inspection requires Chromium.");
  const session = await page.context().newCDPSession(page);
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  for (const [path,selector] of [["/ar",".invoice-intro h1"],["/generator?lang=ar",".doc-form label"]]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("dir","rtl");
    await expect(page.locator(selector).first()).toBeVisible();
    await page.evaluate(async () => { await document.fonts.ready; });
    const {root} = await session.send("DOM.getDocument");
    const {nodeId} = await session.send("DOM.querySelector",{nodeId:root.nodeId,selector});
    const {fonts} = await session.send("CSS.getPlatformFontsForNode",{nodeId});
    expect(fonts.some(font => font.isCustomFont && /IBM Plex Sans Arabic/i.test(font.familyName) && font.glyphCount > 0),path).toBe(true);
  }
});
