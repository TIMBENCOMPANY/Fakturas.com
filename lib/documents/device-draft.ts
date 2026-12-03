import { currencies, emptyDraft, emptyItem, type Draft } from "./model";
import {languageNames} from "./language";
import {templates} from "./templates";
import {logoPng} from "./document-style";

export const deviceDraftKey = "fakturas.public-draft.v1";

export function readDeviceDraft(raw: string): Draft {
  if (raw.length > 190000) throw Error("Invalid draft");
  const envelope = JSON.parse(raw);
  const d = envelope?.draft;
  if (envelope?.version !== 1 || !d || typeof d !== "object" || !Array.isArray(d.items) ||
      d.items.length < 1 || d.items.length > 100 || !Object.hasOwn(currencies,d.currency) ||
      !["invoice","quote"].includes(d.kind) || !templates.some(t=>t.id === d.template) ||
      !/^#[\da-f]{6}$/i.test(d.accent) ||
      (d.documentType !== undefined && !["receipt","proforma","credit-note"].includes(d.documentType)) ||
      (d.paper !== undefined && !["A4","Letter"].includes(d.paper)) ||
      (d.language !== undefined && !Object.hasOwn(languageNames,d.language)) ||
      (d.mode !== undefined && !["light","dark","eco"].includes(d.mode))) throw Error("Invalid draft");
  const draft = emptyDraft();
  for (const k of ["seller","client","sellerAddress","clientAddress","email","notes","date","due"] as const) {
    if(typeof d[k] !== "string" || d[k].length > 1200) throw Error("Invalid draft");
    draft[k]=d[k];
  }
  for(const k of ["paymentDetails","signature","qrUrl"] as const){
    if (d[k] !== undefined && (typeof d[k] !== "string" || d[k].length > 600)) throw Error("Invalid draft");
    draft[k]=d[k];
  }
  if (d.logo !== undefined) logoPng(d.logo);
  Object.assign(draft,{kind:d.kind,template:d.template,accent:d.accent,currency:d.currency,mode:d.mode,documentType:d.documentType,logo:d.logo||undefined,paper:d.paper,language:d.language});
  draft.items=d.items.map((line:Record<string,unknown>)=>{
    const item=emptyItem();
    for(const k of Object.keys(item) as (keyof typeof item)[]){
      const value=line?.[k];
      if(typeof value !== "string" || value.length > 200) throw Error("Invalid line");
      item[k]=value;
    }
    return item;
  });
  return draft;
}

// Read dimensions before decoding. A redraw strips PNG metadata from the stored copy.
export async function prepareLogo(file:File) {
  if (file.size > 2_000_000 || file.size < 33) throw Error("Invalid PNG");
  const header = new DataView(await file.slice(0,24).arrayBuffer());
  if(header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a ||
     header.getUint32(12) !== 0x49484452 || !header.getUint32(16) || !header.getUint32(20) ||
     Math.max(header.getUint32(16),header.getUint32(20)) > 4096) throw Error("Invalid PNG");
  const bitmap=await createImageBitmap(file);
  try {
    for(const size of [256,192,128,80,48]){
      const factor=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(bitmap.width*factor));
      canvas.height=Math.max(1,Math.round(bitmap.height*factor));
      const ctx=canvas.getContext("2d");
      if(!ctx) throw Error("Canvas unavailable");
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const url=canvas.toDataURL("image/png");
      if(url.startsWith("data:image/png;base64,") && url.length <= 22 + 4*Math.floor(22000/3)) {
        logoPng(url);
        return url;
      }
    }
    throw Error("Image too large");
  } finally {bitmap.close();}
}
