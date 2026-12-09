import {foregroundOn} from "./templates";

export type HeaderFace = "sans" | "bold" | "serif" | "mono";
type Fill = "ink" | "accent" | "tint" | "rule";
type TextColor = "accent" | "ink" | "onAccent" | "onInk";
type Role = "seller" | "title" | "number";
type Align = "start" | "center" | "end";
type Box = {x:number;y:number;width:number;height:number;fill:Fill};
type Text = {role:Role;x:number;y:number;maxWidth:number;size:number;align:Align;face:HeaderFace;color:TextColor};
type Logo = {x:number;y:number;width:number;height:number};
type Header = {height:number;boxes:Box[];texts:Text[];logo:Logo;brand?:Logo};

// Logical start-edge coordinates, measured in points from the top of an A4 page.
// Text y is its baseline. Preview, marketing specimens and PDF use the same plan.
const box=(x:number,y:number,width:number,height:number,fill:Fill):Box=>({x,y,width,height,fill});
const type=(role:Role,x:number,y:number,maxWidth:number,size:number,align:Align="start",face:HeaderFace="sans",color:TextColor="ink"):Text=>({role,x,y,maxWidth,size,align,face,color});
const logo=(x:number,y:number,width:number,height:number):Logo=>({x,y,width,height});
export const compactPlatformMark = logo(10,12,15,17);
const header=(boxes:Box[],texts:Text[],mark:Logo):Header=>({height:122,boxes,texts,logo:mark});

function familyHeader(id:string):Header {
  const meridian=id==="meridian", pavilion=id==="pavilion", start=pavilion?54:40;
  const boxes=[box(40,91,515,0.7,"rule")];
  if (meridian) boxes.push(box(40,94,515,0.65,"accent"));
  if (pavilion) boxes.push(box(40,117,3,62,"accent"));
  const plan=header(boxes,[
    type("title",start,152,360,meridian?42:44,"start",meridian?"serif":"bold"),
    type("number",start,178,360,12,"start","bold","accent"),
  ],logo(421,111,134,78));
  return {...plan,height:218,brand:logo(40,38,32,36)};
}

const headers:Record<string,Header> = {
  signature: familyHeader("signature"),
  meridian: familyHeader("meridian"),
  pavilion: familyHeader("pavilion"),
  atelier: header(
    [box(0,0,176,122,"tint"),box(173,0,3,122,"accent"),box(195,105,360,1,"rule")],
    [type("seller",30,89,130,10,"start","bold"),type("title",200,67,350,31,"start","serif"),type("number",200,93,340,10,"start","mono")],
    logo(30,19,105,39)),
  ledger: header(
    [box(40,14,515,2,"accent"),box(40,18,515,1,"accent"),box(40,90,515,25,"tint")],
    [type("seller",48,106,325,10,"start","bold"),type("title",40,70,355,28,"start","bold"),type("number",546,106,148,10,"end","mono")],
    logo(468,32,86,35)),
  studio: header(
    [box(0,0,348,122,"accent"),box(348,0,247,122,"tint"),box(360,14,35,4,"accent")],
    [type("seller",366,92,180,10,"start","bold"),type("title",31,78,290,36,"start","bold","onAccent"),type("number",32,102,260,10,"start","mono","onAccent")],
    logo(456,26,95,36)),
  editorial: header(
    [box(40,14,515,1,"accent"),box(40,110,515,2,"accent"),box(40,114,515,1,"accent")],
    [type("seller",297.5,42,238,9,"center","bold"),type("title",297.5,86,305,34,"center","serif"),type("number",555,102,122,9,"end","mono")],
    logo(40,28,85,30)),
  nordic: header(
    [box(40,28,35,6,"accent"),box(40,109,515,1,"rule")],
    [type("seller",40,53,185,10,"start","bold"),type("title",555,70,312,30,"end","sans"),type("number",555,94,265,9,"end","mono")],
    logo(40,63,83,32)),
  executive: header(
    [box(0,0,595,52,"ink"),box(0,52,595,3,"accent"),box(40,75,4,29,"accent")],
    [type("seller",40,32,370,12,"start","bold","onInk"),type("title",555,99,350,29,"end","serif"),type("number",54,94,146,10,"start","mono")],
    logo(462,9,93,34)),
  mono: header(
    [box(40,23,515,1,"ink"),box(40,23,1,78,"ink"),box(554,23,1,78,"ink"),box(40,101,515,1,"ink"),box(420,23,1,78,"ink")],
    [type("seller",55,47,347,9,"start","mono"),type("title",55,82,348,28,"start","mono"),type("number",488,90,115,9,"center","mono")],
    logo(444,34,89,27)),
  horizon: header(
    [box(0,0,595,45,"accent"),box(0,46,595,3,"tint"),box(40,108,515,1,"accent")],
    [type("seller",40,28,357,11,"start","bold","onAccent"),type("title",40,90,348,30,"start","sans"),type("number",555,89,151,11,"end","mono")],
    logo(477,8,78,29)),
  blueprint: header(
    [box(40,22,515,1,"accent"),box(40,98,515,1,"accent"),box(41,22,1,77,"accent"),box(384,22,1,77,"accent"),box(554,22,1,77,"accent"),box(384,64,171,1,"accent")],
    [type("seller",55,46,309,10,"start","mono"),type("title",55,82,309,27,"start","bold"),type("number",469,86,149,10,"center","mono")],
    logo(422,30,95,27)),
  copper: header(
    [box(40,55,99,1,"accent"),box(456,55,99,1,"accent"),box(275,111,45,2,"accent")],
    [type("seller",298,34,255,11,"center","serif"),type("title",298,75,297,32,"center","serif"),type("number",298,97,255,9,"center","mono")],
    logo(43,15,85,30)),
  classic: header(
    [box(40,20,515,1,"rule"),box(40,100,515,2,"accent"),box(40,105,515,1,"rule")],
    [type("seller",40,45,346,10,"start","serif"),type("title",40,83,339,31,"start","serif"),type("number",555,84,144,10,"end","sans")],
    logo(472,29,83,31)),
};
export function templateHeader(id:string):Header { return headers[id] ?? headers.signature; }

export function visibleHeaderBoxes(plan:Header,mode?:string) {
  return mode==="eco" ? plan.boxes.filter(box=>Math.min(box.width,box.height)<=4) : plan.boxes;
}

export function headerPalette(accent:string,mode:"dark"|"light"|"eco"="light") {
  const dark=mode==="dark", eco=mode==="eco";
  const tint=dark?"#33373a":"#"+[1,3,5].map(start=>Math.round(255*.86+parseInt(accent.slice(start,start+2),16)*.14).toString(16).padStart(2,"0")).join("");
  return {
    fill:{ink:eco?"#454545":"#202226",accent:eco?"#626262":accent,tint:eco?"#888888":tint,rule:dark?"#686a6c":"#a6a6a3"},
    text:{accent:eco?"#444444":foregroundOn(accent)===(dark?"#ffffff":"#000000")?(dark?"#F4F4F2":"#71531D"):accent,ink:dark?"#f4f4f2":"#202124",onAccent:eco?"#202124":foregroundOn(accent),onInk:eco?"#202124":"#ffffff"},
  };
}


export function issuerInitials(name:string) {
  return name.trim().split(/\s+/u).slice(0,2).map(word=>Array.from(word)[0]).join("").toLocaleUpperCase();
}
