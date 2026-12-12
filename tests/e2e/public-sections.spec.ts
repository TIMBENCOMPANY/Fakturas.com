import {expect,test} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {join} from "node:path";
import {publicLanguages,publicPath} from "../../lib/i18n/public-site";

for(const lang of publicLanguages){
  test(`section layouts and accessible navigation in ${lang}`,async({page})=>{
    test.setTimeout(150000);
    await page.emulateMedia({reducedMotion:"reduce"});
    for(const route of ["tools","templates","pricing","about","contact"]){
      const url=publicPath(lang,"/"+route);
      const response=await page.goto(url);
      expect(response?.status()).toBe(200);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute("href","https://fakturas.com"+url);
      await expect(page.locator("main h1")).toHaveCount(1);
      await expect(page.locator("main h1")).toHaveCSS("color","rgb(245, 187, 72)");
      await expect(page.locator(".mk-header")).toBeVisible();
      await expect(page.locator(".mk-footer")).toBeVisible();
      for(const width of [1440,768,390]){
        await page.setViewportSize({width,height:width===1440?900:width===768?1024:844});
        await page.evaluate(async()=>{await document.fonts.ready;});
        expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),url+" "+width).toBeLessThanOrEqual(width);
        const clipped=await page.locator("main :is(h1,h2,h3,p)").evaluateAll(nodes=>
          nodes.filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+1).map(el=>el.textContent));
        expect.soft(clipped,url+" "+width).toEqual([]);
        if(route==="tools"){
          const heights=await page.locator(".tool-pairs article").evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
          expect(heights).toHaveLength(9);
          if(width===1440) expect.soft(Math.max(...heights)-Math.min(...heights),url).toBeLessThan(1);
          if(width===390){
            const spacing=await page.locator(".tool-group").first().evaluate(el=>{
              const [first,second]=el.querySelectorAll("article");
              return second.getBoundingClientRect().top-first.getBoundingClientRect().bottom;
            });
            expect.soft(spacing,url).toBeGreaterThanOrEqual(10);
          }
        }
        if(route==="pricing"){
          await expect(page.locator(".plan-comparison article")).toHaveCount(4);
          await expect(page.locator(".plan-comparison .mk-btn svg")).toHaveCSS("transform",lang==="ar"?/^matrix\(-1/:/^none$/);
          await expect(page.locator(".plan-comparison article:not(.available-plan) :is(a,button,form)")).toHaveCount(0);
        }
        if(route==="templates"){
          await expect(page.locator(".template-rail article")).toHaveCount(14);
          await page.locator(".template-rail img").evaluateAll(async images=>{
            await Promise.all(images.filter(i=>i.getBoundingClientRect().right>0 && i.getBoundingClientRect().left<innerWidth)
              .map(img=>(img as HTMLImageElement).decode()));
          });
        }
        if(route==="about") await page.locator(".about-concept img").evaluate(el=>(el as HTMLImageElement).decode());
        const output=process.env.FAKTURAS_SECTION_PREVIEWS;
        if(output)await page.screenshot({fullPage:true,animations:"disabled",path:join(output,`${route}-${lang}-${width}.png`)});
        if(width===390 || lang==="en" || lang==="ar"){
          const report=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
          expect.soft(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),url+" "+width).toEqual([]);
        }
      }
    }
  });
}

for(const lang of ["en","ar"] as const){
  test(`carousel buttons, touch and keyboard reach the entire ${lang} library`,async({page})=>{
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.setViewportSize({width:1440,height:900});
    await page.goto(publicPath(lang,"/templates"));
    const rail=page.locator(".template-rail"), cards=rail.locator("article");
    const prev=page.locator(".rail-controls button").first(),next=page.locator(".rail-controls button").last();
    await expect(prev).toBeDisabled();
    await expect(cards.nth(3)).toBeInViewport({ratio:.98});
    await next.click();
    await expect(cards.nth(4)).toBeInViewport({ratio:.98});
    await prev.click();
    await expect(cards.first()).toBeInViewport({ratio:.98});
    await rail.focus();
    await page.keyboard.press("End");
    await expect(cards.last()).toBeInViewport({ratio:.98});
    await expect(next).toBeDisabled();
    await page.keyboard.press("Home");
    await expect(prev).toBeDisabled();
    await page.keyboard.press(lang==="ar"?"ArrowLeft":"ArrowRight");
    await expect(cards.nth(4)).toBeInViewport({ratio:.98});
    await page.setViewportSize({width:390,height:844});
    await page.keyboard.press("Home");
    await expect(prev).toBeDisabled();
    const client=await page.context().newCDPSession(page);
    await client.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
    const touch=async(type:"touchStart"|"touchMove"|"touchEnd",x:number)=>
      client.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x:lang==="ar"?390-x:x,y:500}]});
    await touch("touchStart",330);
    for(let x=310;x>=50;x-=20)await touch("touchMove",x);
    await touch("touchEnd",50);
    await expect(prev).toBeEnabled();
    await expect(cards.first()).not.toBeInViewport();
  });
}
