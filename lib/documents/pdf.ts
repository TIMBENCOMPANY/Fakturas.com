import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { money, validateDraft, type Draft } from "./model";
import { foregroundOn, templateFor } from "./templates";

export async function renderPdf(d: Draft, number = "Draft") {
  const totals = validateDraft(d);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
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
  const hex = d.accent.slice(1);
  const channels = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const accent = rgb(channels[0], channels[1], channels[2]),
    ink = rgb(0.09, 0.09, 0.09),
    white = rgb(1, 1, 1);
  const contrast = foregroundOn(d.accent) === "#000000" ? rgb(0, 0, 0) : white;
  const { layout, tableStyle } = templateFor(d.template);
  let page = pdf.addPage([595, 842]),
    y = 788;
  const width = (s: string, size: number) => font.widthOfTextAtSize(s, size);
  const draw = (s: string, x: number, at: number, size = 10, color = ink) =>
    page.drawText(s, { x, y: at, size, font, color });
  const right = (s: string, x: number, at: number, size = 10) =>
    draw(s, x - width(s, size), at, size);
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
    page = pdf.addPage([595, 842]);
    draw(number, 40, 794, 12);
    right(d.kind.toUpperCase(), 555, 794);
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
  const title = d.kind === "quote" ? "Quote" : "Invoice";
  const headerSize = layout === "masthead" ? 37 : 34;
  const sellerHeader = wrap(d.seller, 365, 10)[0];
  if (layout === "band") {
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
    if (layout === "sidebar")
      page.drawRectangle({ x: 0, y: 0, width: 12, height: 842, color: accent });
  }
  page.drawLine({
    start: { x: 40, y: 740 },
    end: { x: 555, y: 740 },
    thickness: 2,
    color: accent,
  });
  draw("Issued", 40, 718, 9);
  draw(d.date, 40, 700, 12);
  draw(d.kind === "quote" ? "Valid until" : "Due date", 305, 718, 9);
  draw(d.due, 305, 700, 12);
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
  draw("FROM", 40, y, 9);
  draw("BILL TO", 305, y, 9);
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
    if (tableStyle === "compact")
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
        color: rgb(0.94, 0.94, 0.94),
      });
    draw("Description", 45, y, 9);
    right("Qty", 287, y, 9);
    right("Unit price", 370, y, 9);
    right("Disc.", 413, y, 9);
    right("VAT", 453, y, 9);
    right("Amount", 550, y, 9);
    y -= 25;
  }
  tableHead();
  for (const [i, item] of d.items.entries()) {
    const desc = wrap(item.description, 195, 9);
    if (y - Math.min(desc.length, 4) * 14 < 55) {
      nextPage();
      tableHead();
    }
    right(item.quantity, 287, y, 8);
    right(item.price, 370, y, 8);
    right(item.discount + "%", 413, y, 8);
    right(item.vat + "%", 453, y, 8);
    right(money(totals.lines[i], d.currency), 550, y, 8);
    for (const line of desc) {
      if (y - 14 < 55) {
        nextPage();
        tableHead();
      }
      draw(line, 45, y, 9);
      y -= 14;
    }
    if (tableStyle === "ruled")
      page.drawLine({
        start: { x: 40, y: y + 5 },
        end: { x: 555, y: y + 5 },
        thickness: 0.4,
        color: accent,
      });
    y -= tableStyle === "compact" ? 3 : 9;
  }
  ensure(106);
  y -= 7;
  for (const [label, value] of [
    ["Subtotal", totals.subtotal],
    ["Discount", -totals.discount],
    ["VAT", totals.vat],
    ["Total (" + d.currency + ")", totals.total],
  ] as const) {
    const isTotal = label.startsWith("Total");
    if (isTotal) {
      page.drawLine({
        start: { x: 320, y: y + 13 },
        end: { x: 555, y: y + 13 },
        thickness: 1.25,
        color: accent,
      });
      y -= 5;
    }
    draw(label, 325, y, isTotal ? 14 : 10);
    right(money(value, d.currency), 550, y, isTotal ? 14 : 10);
    y -= 20;
  }
  if (d.notes) {
    ensure(50);
    y -= 10;
    para("NOTES", 9);
    para(d.notes);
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
      x: 40,
      y: 21,
      width: 16,
      height: 16,
      color: rgb(0, 0, 0),
    });
    p.drawImage(mark, { x: 42, y: 23, width: 12, height: 12 });
    p.drawText("Created with FAKTURAS", {
      x: 62,
      y: 25,
      font,
      size: 8,
      color: ink,
    });
    p.drawText(String(i + 1) + " / " + pages.length, {
      x: 520,
      y: 25,
      font,
      size: 8,
      color: ink,
    });
  });
  return pdf.save();
}
