import { mkdir, writeFile } from "node:fs/promises";
import { messages } from "./copy.mjs";
import { renderMail } from "./render.mjs";
const output = new URL("../../.vercel/mail-previews/", import.meta.url);
await mkdir(output, {recursive:true});
const links = [];
for (const [lang, variants] of Object.entries(messages)) {
  for (const kind of Object.keys(variants)) {
    const file = lang + "-" + kind + ".html";
    const {subject,html} = renderMail(kind,lang,true);
    // Offline specimens contain no live actions, trackers or remote images.
    const offline = html.replaceAll("https://fakturas.com/brand/fakturas-mark.png","../../public/brand/fakturas-mark.png")
      .replace(/href="\{\{ .SiteURL \}\}[^"]*"/g,'href="#preview"');
    await writeFile(new URL(file,output),offline);
    links.push('<li><a href="'+file+'">'+lang.toUpperCase()+" · "+subject+"</a></li>");
  }
}
await writeFile(new URL("index.html",output),'<!doctype html><html lang="en"><meta charset="utf-8"><title>FAKTURAS email proofs</title><h1>FAKTURAS email proofs</h1><ul>'+links.join("\n")+"</ul></html>");
