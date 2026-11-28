import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { money, validateDraft, type Draft } from "./model";
import { templateFor } from "./templates";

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
  const hex = d.accent.slice(1);
  const channels = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const accent = rgb(channels[0], channels[1], channels[2]),
    ink = rgb(0.09, 0.09, 0.09),
    white = rgb(1, 1, 1);
  const contrast =
    channels.reduce(
      (sum, v, i) =>
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
      0,
    ) > 0.179
      ? ink
      : white;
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
  const title = d.kind === "quote" ? "QUOTE" : "INVOICE";
  if (layout === "band") {
    page.drawRectangle({ x: 0, y: 747, width: 595, height: 95, color: accent });
    draw(title, 40, 783, 27, contrast);
  } else if (layout === "masthead") {
    draw(title, (595 - width(title, 27)) / 2, 783, 27);
  } else {
    draw(title, 40, 783, 27);
    if (layout === "sidebar")
      page.drawRectangle({ x: 0, y: 0, width: 12, height: 842, color: accent });
  }
  page.drawLine({
    start: { x: 40, y: 740 },
    end: { x: 555, y: 740 },
    thickness: 2,
    color: accent,
  });
  y = 713;
  para(number, 14);
  para(
    "Issued " +
      d.date +
      "     •     " +
      (d.kind === "quote" ? "Valid until " : "Due ") +
      d.due,
  );
  y -= 8;
  para("FROM", 9);
  para(d.seller, 13);
  if (d.sellerAddress) para(d.sellerAddress);
  y -= 6;
  para("BILL TO", 9);
  para(d.client, 13);
  if (d.clientAddress) para(d.clientAddress);
  if (d.email) para(d.email);
  y -= 10;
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
    draw(label, 325, y, 11);
    right(money(value, d.currency), 550, y, 11);
    y -= 20;
  }
  if (d.notes) {
    ensure(50);
    y -= 10;
    para("NOTES", 9);
    para(d.notes);
  }
  const pages = pdf.getPages();
  pages.forEach((p, i) =>
    p.drawText(String(i + 1) + " / " + pages.length, {
      x: 520,
      y: 25,
      font,
      size: 8,
      color: ink,
    }),
  );
  return pdf.save();
}
