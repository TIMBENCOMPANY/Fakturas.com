import { readFile } from "node:fs/promises";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { PDFDocument, StandardFonts, rgb, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { money, validateDraft, type Draft } from "./model";
import { documentDate, documentLanguage, documentText } from "./language";
import { foregroundOn, templateFor } from "./templates";
import { pdfTextRuns } from "./pdf-text";
import { documentTitle, displaysDueDate, logoPng, printLabels, totalTitle } from "./document-style";
import { documentQr } from "./qr";
import { compactPlatformMark, issuerInitials, headerPalette, templateHeader, visibleHeaderBoxes, type HeaderFace } from "./template-header";

const pdfColor = (hex:string) => rgb(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255) as [number,number,number]);

export async function renderPdf(d: Draft, issuedNumber?: string) {
  const totals = validateDraft(d);
  const lang = documentLanguage(d.language);
  const rtl = lang === "ar";
  const t = documentText(lang);
  const number = issuedNumber ?? t("Draft");
  const title = documentTitle(d,lang);
  const labels = printLabels(lang);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setLanguage(lang);
  pdf.setSubject(title);
  pdf.setTitle(number + " · " + d.seller);
  pdf.setCreationDate(new Date(d.date));
  pdf.setModificationDate(new Date(d.date));
  const font = await pdf.embedFont(
    await readFile(path.join(process.cwd(), "assets/pdf/DejaVuSans.ttf")),
    { subset: true },
  );
  const mark = await pdf.embedPng(
    await readFile(path.join(process.cwd(), "public/brand/fakturas-mark.png")),
  );
  let logo;
  if (d.logo) {
    const png = logoPng(d.logo);
    // Bound inflation before passing a customer-supplied raster to the PDF decoder.
    if (inflateSync(Buffer.concat(png.compressed), {maxOutputLength:png.decodedSize}).length !== png.decodedSize)
      throw Error("Invalid PNG raster.");
    logo = await pdf.embedPng(png.data);
  }
  const dark = d.mode === "dark", eco = d.mode === "eco";
  const hex = eco ? "616161" : d.accent.slice(1);
  const channels = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const accent = rgb(channels[0], channels[1], channels[2]),
    ink = dark ? rgb(.95,.95,.95) : rgb(0.09, 0.09, 0.09),
    white = rgb(1, 1, 1);
  const contrast = foregroundOn(d.accent) === "#000000" ? rgb(0, 0, 0) : white;
  const { family, tableStyle, rules, columnHead, recipientFirst, tintedTotal, itemLeading, itemGap } = templateFor(d.template);
  const tint = dark ? rgb(.22,.23,.24) : rgb(...channels.map(channel => 0.83 + 0.17 * channel) as [number,number,number]);
  function addPage() {
    const sheet = pdf.addPage([595,842]);
    if (dark) {
      const bleed=d.paper==="Letter" ? (612*842/792-595)/2 : 0;
      sheet.drawRectangle({x:-bleed,y:0,width:595+2*bleed,height:842,color:family?rgb(.035,.035,.035):rgb(.09,.1,.11)});
    }
    if (family) sheet.drawRectangle({x:15,y:15,width:565,height:812,borderWidth:.65,borderColor:dark?rgb(.33,.33,.33):rgb(.6,.6,.6)});
    return sheet;
  }
  let page = addPage(),
    y = 788;
  const width = (s: string, size: number) => pdfTextRuns(s, rtl).reduce((sum, run) => sum + font.widthOfTextAtSize(run, size), 0);
  function drawRuns(target: PDFPage, s: string, x: number, y: number, size: number, color = ink) {
    for (const run of pdfTextRuns(s, rtl)) {
      target.drawText(run, { x, y, size, font, color });
      x += font.widthOfTextAtSize(run, size);
    }
  }
  const draw = (s: string, x: number, at: number, size = 10, color = ink) =>
    drawRuns(page, s, rtl ? 595 - x - width(s, size) : x, at, size, color);
  const right = (s: string, x: number, at: number, size = 10, color = ink) =>
    draw(s, x - width(s, size), at, size, color);
  function numericCell(text: string, end: number, available: number, at: number, size: number, color = ink) {
    const measured = width(text, size);
    right(text, end, at, measured > available ? size * available / measured : size, color);
  }
  function wrap(s: string, max: number, size: number) {
    const result: string[] = [];
    for (const paragraph of s.split("\n")) {
      let line = "";
      for (const word of paragraph.trim().split(/\s+/)) {
        const candidate = line ? line + " " + word : word;
        if (width(candidate, size) <= max) {
          line = candidate;
          continue;
        }
        if (line) {
          result.push(line);
          line = "";
        }
        if (width(word, size) <= max) {
          line = word;
          continue;
        }
        for (const ch of word) {
          if (line && width(line + ch, size) > max) {
            result.push(line.trimEnd());
            line = "";
          }
          line += ch;
        }
      }
      result.push(line);
    }
    return result;
  }
  function nextPage() {
    page = addPage();
    draw(number, 40, 794, 12);
    right(title.toLocaleUpperCase(lang), 555, 794);
    y = 755;
  }
  function ensure(space: number) {
    if (y - space < 55) nextPage();
  }
  function para(s: string, size = 10, max = 515) {
    for (const line of wrap(s, max, size)) {
      ensure(size + 6);
      draw(line, 40, y, size);
      y -= size + 6;
    }
  }
  const head=templateHeader(d.template);
  const palette=headerPalette(d.accent,d.mode);
  for (const box of visibleHeaderBoxes(head,d.mode)) {
    page.drawRectangle({x:rtl?595-box.x-box.width:box.x,y:842-box.y-box.height,width:box.width,height:box.height,color:pdfColor(palette.fill[box.fill])});
  }
  const faces:Record<Exclude<HeaderFace,"sans">,StandardFonts>={bold:StandardFonts.HelveticaBold,serif:StandardFonts.TimesRomanBold,mono:StandardFonts.CourierBold};
  const fontCache = new Map<HeaderFace,typeof font>();
  for (const slot of head.texts) {
    // Show the full business name in the address block. Keep lengthy letterheads
    // within their allotted column without distorting the typeface.
    const value=slot.role==="seller"?wrap(d.seller,slot.maxWidth*1.25,slot.size)[0]:slot.role==="number"?number:title;
    let face=font;
    if (slot.face!=="sans" && !rtl) {
      let candidate=fontCache.get(slot.face);
      if (!candidate) { candidate=pdf.embedStandardFont(faces[slot.face]); fontCache.set(slot.face,candidate); }
      const charset=candidate.getCharacterSet();
      if ([...value].every(char=>charset.includes(char.codePointAt(0)!))) face=candidate;
    }
    const runs=pdfTextRuns(value,rtl);
    const nominal=runs.reduce((n,run)=>n+face.widthOfTextAtSize(run,slot.size),0);
    const size=slot.size*Math.min(1,slot.maxWidth/Math.max(1,nominal));
    const w=nominal*size/slot.size;
    const logical=slot.x-(slot.align==="center"?w/2:slot.align==="end"?w:0);
    let x=rtl?595-logical-w:logical;
    for (const run of runs) {
      page.drawText(run,{x,y:842-slot.y,size,font:face,color:pdfColor(palette.text[slot.color])});
      x+=face.widthOfTextAtSize(run,size);
    }
  }
  const brand = head.brand ?? compactPlatformMark;
  page.drawImage(mark, {x:rtl?595-brand.x-brand.width:brand.x, y:842-brand.y-brand.height, width:brand.width, height:brand.height});
  if (head.brand) {
    const wordmark=pdf.embedStandardFont(StandardFonts.HelveticaBold);
    const wordWidth=wordmark.widthOfTextAtSize("FAKTURAS",17);
    page.drawText("FAKTURAS",{x:rtl?595-81-wordWidth:81,y:780,size:17,font:wordmark,color:ink});
    right(t("Created with Fakturas").toLocaleUpperCase(lang),555,781,8);
    const slot=head.logo, sx=rtl?595-slot.x-slot.width:slot.x;
    page.drawRectangle({x:sx,y:842-slot.y-slot.height,width:slot.width,height:slot.height,
      borderWidth:.55,borderColor:pdfColor(palette.fill.rule),...(eco?{}:{color:dark?rgb(.085,.085,.085):rgb(.974,.974,.97)})});
    if (!logo) {
      const initials=issuerInitials(d.seller);
      const size=Math.min(23,100/Math.max(width(initials,1),1));
      draw(initials,slot.x+(slot.width-width(initials,size))/2,842-slot.y-slot.height/2-size/3,size,pdfColor(palette.text.accent));
    }
  }
  if (logo) {
    const slot=head.logo, dims=logo.scaleToFit(slot.width-(family?16:0),slot.height-(family?12:0));
    const x=slot.x+(slot.width-dims.width)/2;
    page.drawImage(logo,{x:rtl?595-x-dims.width:x,y:842-slot.y-(slot.height+dims.height)/2,width:dims.width,height:dims.height});
  }
  for (const [x, top, w, h] of eco ? [] : rules) {
    page.drawRectangle({x: rtl ? 595 - x - w : x, y:842 - top - h, width:w, height:h, color:accent});
  }
  if (!family) {
  draw(t("Issued"), 40, 699, 9);
  draw(documentDate(d.date, lang), 40, 682, 11);
  if (displaysDueDate(d)) {
    draw(t(d.kind === "quote" ? "Valid until" : "Due date"), 305, 699, 9);
    draw(documentDate(d.due, lang), 305, 682, 11);
  }

  }
  y = family?603:648;
  const sellerLines = [
    ...wrap(d.seller, 240, 12),
    ...wrap(d.sellerAddress, 240, 10),
  ];
  const clientLines = [
    ...wrap(d.client, 240, 12),
    ...wrap(d.clientAddress, 240, 10),
    ...wrap(d.email, 240, 10),
  ];
  const sellerX=recipientFirst?305:40, clientX=recipientFirst?40:305;
  draw(t(family?"Issued by":"From").toLocaleUpperCase(lang), sellerX, y, 9);
  draw(t(family?"Billed to":"Bill to").toLocaleUpperCase(lang), clientX, y, 9);
  y -= 20;
  for (let i = 0; i < Math.max(sellerLines.length, clientLines.length); i++) {
    ensure(15);
    if (sellerLines[i]) draw(sellerLines[i], sellerX, y, i === 0 ? 12 : 10);
    if (clientLines[i]) draw(clientLines[i], clientX, y, i === 0 ? 12 : 10);
    y -= 15;
  }
  if (family) {
    ensure(29);
    draw(t("Issue date")+" · "+documentDate(d.date,lang),sellerX,y,9);
    if (displaysDueDate(d)) draw(t(d.kind==="quote"?"Valid until":"Due date")+" · "+documentDate(d.due,lang),clientX,y,9);
    y-=22;
  }
  y -= 16;
  function tableHead() {
    ensure(46);
    if (eco || columnHead === "line" || columnHead === "double")
      page.drawLine({
        start: { x: 40, y: y - 5 },
        end: { x: 555, y: y - 5 },
        thickness: 1,
        color: accent,
      });
    else
      page.drawRectangle({
        x: 40,
        y: y - 6,
        width: 515,
        height: 20,
        color: columnHead === "solid" ? accent : tint,
      });
    if (!eco && columnHead === "double") page.drawLine({start:{x:40,y:y+14},end:{x:555,y:y+14},thickness:.65,color:accent});
    const headInk=!eco && columnHead==="solid" ? contrast : ink;
    draw(t("Description"), 45, y, 9,headInk);
    numericCell(t("Qty"), 287, 42, y, 9,headInk);
    numericCell(t("Unit price"), 370, 78, y, 9,headInk);
    numericCell(t("Discount"), 413, 38, y, 8,headInk);
    numericCell(t("VAT"), 453, 35, y, 9,headInk);
    numericCell(t("Amount"), 550, 92, y, 9,headInk);
    y -= 25;
  }
  tableHead();
  for (const [i, item] of d.items.entries()) {
    const desc = wrap(item.description, 195, 9);
    if (y - Math.min(desc.length, 4) * itemLeading < 55) {
      nextPage();
      tableHead();
    }
    numericCell(item.quantity, 287, 42, y, 8);
    numericCell(item.price, 370, 78, y, 8);
    numericCell(item.discount + "%", 413, 38, y, 8);
    numericCell(item.vat + "%", 453, 35, y, 8);
    numericCell(money(totals.lines[i], d.currency, lang), 550, 92, y, 8);
    for (const line of desc) {
      if (y - itemLeading < 55) {
        nextPage();
        tableHead();
      }
      draw(line, 45, y, 9);
      y -= itemLeading;
    }
    if (family || tableStyle === "ruled")
      page.drawLine({
        start: { x: 40, y: y + 5 },
        end: { x: 555, y: y + 5 },
        thickness: 0.4,
        color: family?pdfColor(palette.fill.rule):accent,
      });
    y -= itemGap;
  }
  ensure(106);
  y -= 7;
  const summary = [
    [t("Subtotal"), totals.subtotal],
    [t("Discount"), -totals.discount],
    [t("VAT"), totals.vat],
    [totalTitle(d,lang) + " (" + d.currency + ")", totals.total],
  ] as const;
  const rows = summary.map(([label, value], index) => ({
    label, value: money(value, d.currency, lang), size: index === summary.length - 1 ? 14 : 10,
  }));
  // A translated label and a 13-digit total must both fit at full size.
  const start = Math.min(325, ...rows.map(row => 550 - width(row.label, row.size) - width(row.value, row.size) - 14));
  const qr=documentQr(d.qrUrl);
  function drawQr(top:number,side:number) {
    if (!qr) return;
    const x=rtl?555-side:40, unit=side/qr.size;
    page.drawRectangle({x,y:top-side,width:side,height:side,color:white});
    for (const run of qr.runs)
      page.drawRectangle({x:x+run.x*unit,y:top-(run.y+1)*unit,width:run.length*unit,height:unit,color:rgb(0,0,0)});
  }
  const sideQr=family && !!qr && start>135;
  if (sideQr) drawQr(y+8,78);
  for (const [index, row] of rows.entries()) {
    const isTotal = index === rows.length - 1;
    if (isTotal) {
      if ((tintedTotal || family) && !eco) page.drawRectangle({
        x: rtl ? 40 : start - 5, y:y - 12, width:560 - start, height:25, color:family?accent:tint,
      });
      page.drawLine({
        start: { x: rtl ? 40 : start - 5, y: y + 13 },
        end: { x: rtl ? 600 - start : 555, y: y + 13 },
        thickness: 1.25,
        color: accent,
      });
      y -= 5;
    }
    draw(row.label, start, y, row.size,isTotal && family && !eco?contrast:ink);
    right(row.value, 550, y, row.size,isTotal && family && !eco?contrast:ink);
    y -= 20;
  }
  if (d.notes) {
    ensure(50);
    y -= 10;
    para(t("Notes").toLocaleUpperCase(lang), 9);
    para(d.notes);
  }
  if (d.paymentDetails) {
    ensure(45);
    para(labels.payment,9);
    para(d.paymentDetails);
    y -= 8;
  }
  if (qr && !sideQr) {
    ensure(119);
    drawQr(y,92);
    y-=104;
    para(new URL(qr.target).host,8);
  }
  if (d.signature) {
    ensure(50);
    para(labels.signature,9);
    para(d.signature,12);
  }
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    p.drawLine({
      start: { x: 40, y: 46 },
      end: { x: 555, y: 46 },
      thickness: 0.4,
      color: rgb(0.82, 0.82, 0.82),
    });
    if (!family) {
    p.drawRectangle({
      x: rtl ? 539 : 40,
      y: 21,
      width: 16,
      height: 16,
      color: rgb(0, 0, 0),
    });
    p.drawImage(mark, { x: rtl ? 541 : 42, y: 23, width: 12, height: 12 });
    }
    const imprint = "Fakturas.com";
    drawRuns(p, imprint, family?(595-width(imprint,10))/2:rtl?533-width(imprint,8):62, 25, family?10:8, family?pdfColor(palette.text.accent):ink);
    p.drawText(String(i + 1) + " / " + pages.length, {
      x: rtl ? 40 : 520,
      y: 25,
      font,
      size: 8,
      color: ink,
    });
    if (d.paper === "Letter") {
      const scale = 792 / 842;
      p.scaleContent(scale, scale);
      p.translateContent((612 - 595 * scale) / 2, 0);
      p.setSize(612, 792);
    }
  });
  return pdf.save();
}
