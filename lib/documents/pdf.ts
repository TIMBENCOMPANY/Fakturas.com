import { readFile } from "node:fs/promises";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { PDFDocument, rgb, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { money, validateDraft, type Draft } from "./model";
import { documentDate, documentLanguage, documentText } from "./language";
import { foregroundOn, templateFor } from "./templates";
import { pdfTextRuns } from "./pdf-text";
import { documentTitle, displaysDueDate, logoPng, printLabels, totalTitle } from "./document-style";
import { documentQr } from "./qr";

export async function renderPdf(d: Draft, issuedNumber?: string, verifiedId?: string) {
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
  const { layout, tableStyle, rules, tintedColumns, tintedTotal, headingSize, itemLeading, itemGap } = templateFor(d.template);
  const tint = dark ? rgb(.22,.23,.24) : rgb(...channels.map(channel => 0.83 + 0.17 * channel) as [number,number,number]);
  function addPage() {
    const sheet = pdf.addPage([595,842]);
    if (dark) sheet.drawRectangle({x:0,y:0,width:595,height:842,color:rgb(.09,.1,.11)});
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
  const right = (s: string, x: number, at: number, size = 10) =>
    draw(s, x - width(s, size), at, size);
  function numericCell(text: string, end: number, available: number, at: number, size: number) {
    const measured = width(text, size);
    right(text, end, at, measured > available ? size * available / measured : size);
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
  const headerSize = Math.min(headingSize, headingSize*325/Math.max(1,width(title,headingSize)));
  const sellerHeader = wrap(d.seller, 365, 10)[0];
  if (layout === "band" && !eco) {
    page.drawRectangle({ x: 0, y: 747, width: 595, height: 95, color: accent });
    draw(sellerHeader, 40, 810, 10, contrast);
    draw(title, 40, 762, headerSize, contrast);
    draw(number, 555 - width(number, 12), 766, 12, contrast);
  } else if (layout === "masthead") {
    draw(sellerHeader, (595 - width(sellerHeader, 10)) / 2, 808, 10);
    draw(title, (595 - width(title, headerSize)) / 2, 763, headerSize);
    draw(number, 555 - width(number, 10), 753, 10);
  } else {
    draw(sellerHeader, 40, 808, 10);
    draw(title, 40, 762, headerSize);
    right(number, 555, 766, 12);
    if (layout === "sidebar" && !eco)
      page.drawRectangle({ x: rtl ? 583 : 0, y: 0, width: 12, height: 842, color: accent });
  }
  if (logo) {
    const dims = logo.scaleToFit(68,25);
    page.drawImage(logo,{x:rtl?40:555-dims.width,y:796,width:dims.width,height:dims.height});
  }
  for (const [x, top, w, h] of eco ? [] : rules) {
    page.drawRectangle({x: rtl ? 595 - x - w : x, y:842 - top - h, width:w, height:h, color:accent});
  }
  page.drawLine({
    start: { x: 40, y: 740 },
    end: { x: 555, y: 740 },
    thickness: 2,
    color: accent,
  });
  draw(t("Issued"), 40, 718, 9);
  draw(documentDate(d.date, lang), 40, 700, 12);
  if (displaysDueDate(d)) {
    draw(t(d.kind === "quote" ? "Valid until" : "Due date"), 305, 718, 9);
    draw(documentDate(d.due, lang), 305, 700, 12);
  }
  y = 664;
  const sellerLines = [
    ...wrap(d.seller, 240, 12),
    ...wrap(d.sellerAddress, 240, 10),
  ];
  const clientLines = [
    ...wrap(d.client, 240, 12),
    ...wrap(d.clientAddress, 240, 10),
    ...wrap(d.email, 240, 10),
  ];
  draw(t("From").toLocaleUpperCase(lang), 40, y, 9);
  draw(t("Bill to").toLocaleUpperCase(lang), 305, y, 9);
  y -= 20;
  for (let i = 0; i < Math.max(sellerLines.length, clientLines.length); i++) {
    ensure(15);
    if (sellerLines[i]) draw(sellerLines[i], 40, y, i === 0 ? 12 : 10);
    if (clientLines[i]) draw(clientLines[i], 305, y, i === 0 ? 12 : 10);
    y -= 15;
  }
  y -= 16;
  function tableHead() {
    ensure(46);
    if (eco || (tableStyle === "compact" && !tintedColumns))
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
        color: tintedColumns || dark ? tint : rgb(0.94, 0.94, 0.94),
      });
    draw(t("Description"), 45, y, 9);
    numericCell(t("Qty"), 287, 42, y, 9);
    numericCell(t("Unit price"), 370, 78, y, 9);
    numericCell(t("Discount"), 413, 38, y, 8);
    numericCell(t("VAT"), 453, 35, y, 9);
    numericCell(t("Amount"), 550, 92, y, 9);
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
    if (tableStyle === "ruled")
      page.drawLine({
        start: { x: 40, y: y + 5 },
        end: { x: 555, y: y + 5 },
        thickness: 0.4,
        color: accent,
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
  for (const [index, row] of rows.entries()) {
    const isTotal = index === rows.length - 1;
    if (isTotal) {
      if (tintedTotal && !eco) page.drawRectangle({
        x: rtl ? 40 : start - 5, y:y - 12, width:560 - start, height:25, color:tint,
      });
      page.drawLine({
        start: { x: rtl ? 40 : start - 5, y: y + 13 },
        end: { x: rtl ? 600 - start : 555, y: y + 13 },
        thickness: 1.25,
        color: accent,
      });
      y -= 5;
    }
    draw(row.label, start, y, row.size);
    right(row.value, 550, y, row.size);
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
  if (issuedNumber && d.documentType==="credit-note" && d.originalNumber) para(d.originalNumber,10);
  for (const [target,verification] of [[d.qrUrl,false],[verifiedId && "https://fakturas.com/verify#"+verifiedId,true]] as const) {
    const qr = documentQr(target);
    if (!qr) continue;
    const side = 92, unit = side / qr.size;
    ensure(side+27);
    const x = rtl ? 555-side : 40;
    page.drawRectangle({x,y:y-side,width:side,height:side,color:white});
    for (const run of qr.runs) {
      page.drawRectangle({x:x+run.x*unit,y:y-(run.y+1)*unit,width:run.length*unit,height:unit,color:rgb(0,0,0)});
    }
    y -= side+12;
    para(verification ? "fakturas.com/verify" : new URL(qr.target).host,8);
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
    p.drawRectangle({
      x: rtl ? 539 : 40,
      y: 21,
      width: 16,
      height: 16,
      color: rgb(0, 0, 0),
    });
    p.drawImage(mark, { x: rtl ? 541 : 42, y: 23, width: 12, height: 12 });
    const imprint = "Fakturas.com";
    drawRuns(p, imprint, rtl ? 533 - width(imprint, 8) : 62, 25, 8);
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
