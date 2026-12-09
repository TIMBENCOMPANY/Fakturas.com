import {describe,expect,it} from "vitest";
import {templates} from "@/lib/documents/templates";
import {templateHeader,headerPalette,visibleHeaderBoxes} from "@/lib/documents/template-header";

describe("the shared invoice letterheads",()=>{
  it("keeps all letterhead slots within the A4 composition and clear of each logo",()=>{
    const plans = templates.map(template=>templateHeader(template.id));
    expect(new Set(plans.map(plan=>JSON.stringify(plan))).size).toBe(14);
    expect(templates.slice(0,3).map(t=>t.id)).toEqual(["signature","meridian","pavilion"]);
    expect(plans.filter(plan=>plan.brand)).toHaveLength(3);
    for (const plan of plans) {
      expect(plan.texts.map(slot=>slot.role).sort()).toEqual(plan.brand?["number","title"]:["number","seller","title"]);
      for (const box of [...plan.boxes,plan.logo]) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x+box.width).toBeLessThanOrEqual(595);
        expect(box.y+box.height).toBeLessThanOrEqual(plan.height);
      }
      for (const slot of plan.texts) {
        const left=slot.x-(slot.align==="end"?slot.maxWidth:slot.align==="center"?slot.maxWidth/2:0);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left+slot.maxWidth).toBeLessThanOrEqual(595);
        const above=slot.y+slot.size*.18<=plan.logo.y;
        const below=slot.y-slot.size*.8>=plan.logo.y+plan.logo.height;
        const outside=left+slot.maxWidth<=plan.logo.x || left>=plan.logo.x+plan.logo.width;
        expect(above||below||outside,slot.role+" logo overlap").toBe(true);
      }
    }
  });
  it("keeps the user-selected accent in both color modes and omits large fills in Eco Print",()=>{
    expect(headerPalette("#ffffff","dark").text.onAccent).toBe("#000000");
    expect(headerPalette("#000000","light").text.onAccent).toBe("#ffffff");
    expect(headerPalette("#a2593d","dark").fill.accent).toBe("#a2593d");
    for (const template of templates) {
      const boxes = visibleHeaderBoxes(templateHeader(template.id),"eco");
      expect(boxes.every(box=>Math.min(box.width,box.height)<=4)).toBe(true);
    }
  });
});
