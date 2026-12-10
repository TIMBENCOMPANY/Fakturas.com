import {test, expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import examples from "../../lib/i18n/tool-examples.json";
import {productPath, publicPath, type PublicLanguage} from "../../lib/i18n/public-site";

for (const example of examples) {
  test(example.lang+" "+example.kind+" example is accessible and opens the right tool", async ({page}) => {
    const lang = example.lang as PublicLanguage;
    const path = publicPath(lang, "/tools/"+example.kind+"-generator");
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", {level: 1})).toHaveText(example.title);
    await expect(main.getByRole("link", {name:example.related})).toHaveAttribute("href", publicPath(lang,"/tools/"+example.relatedSlug));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href","https://fakturas.com"+path);
    const image = main.getByRole("img", {name:example.alt});
    for (const width of [1366,320]) {
      await page.setViewportSize({width,height:768});
      await image.scrollIntoViewIfNeeded();
      await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(600);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    expect((await new AxeBuilder({page}).include("main").withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze()).violations).toEqual([]);
    const editor = main.getByRole("link", {name:example.cta,exact:true});
    const destination = productPath(lang,"/generator?doc="+example.kind);
    await expect(editor).toHaveAttribute("href",destination);
    await editor.click();
    await expect(page).toHaveURL(url=>url.pathname+url.search===destination);
  });
}
