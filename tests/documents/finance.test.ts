import { describe, it, expect, vi } from "vitest";
import {
  emptyDraft,
  emptyItem,
  calculate,
  money,
  validateDraft,
} from "@/lib/documents/model";
import { templates } from "@/lib/documents/templates";
import { renderPdf } from "@/lib/documents/pdf";
import { PDFDocument, PDFPage } from "pdf-lib";
const item = {
  ...emptyItem(),
  description: "Service",
  quantity: "2.5",
  price: "19.99",
  discount: "10",
  vat: "20",
};
const draft = {
  ...emptyDraft(),
  seller: "Crème Studio",
  client: "Müller",
  items: [item],
};
describe("invoice arithmetic", () => {
  it("preserves every minor unit of a large discounted subtotal", () => {
    expect(money(100000000000000001n, "USD", "en-US")).toBe(
      "$1,000,000,000,000,000.01",
    );
    expect(money(-1n, "USD", "en-US")).toBe("-$0.01");
  });
  it("rounds line gross, discount and tax independently to minor units", () => {
    expect(calculate([item], "EUR")).toEqual({
      subtotal: 4998n,
      discount: 500n,
      vat: 900n,
      total: 5398n,
      lines: [5398n],
    });
  });
  it("rounds a half minor unit upwards for JPY and BHD", () => {
    expect(
      calculate([{ ...emptyItem(), price: "1", quantity: "0.5" }], "JPY").total,
    ).toBe(1n);
    expect(
      calculate([{ ...emptyItem(), price: "0.001", quantity: "0.5" }], "BHD")
        .total,
    ).toBe(1n);
  });
  it("rejects unsupported precision, non-finite inputs and excess discounts", () => {
    for (const patch of [
      { quantity: "1.0001" },
      { price: "0.001" },
      { price: "Infinity" },
      { discount: "100.01" },
      { quantity: "0" },
    ])
      expect(() => calculate([{ ...item, ...patch }], "EUR")).toThrow();
    expect(() => validateDraft({ ...draft, date: "2025-02-30" })).toThrow();
  });
  it("provides fourteen distinct templates even with a custom accent color", () => {
    expect(new Set(templates.map((t) => t.id)).size).toBe(14);
    expect(
      new Set(templates.filter(t=>!["meridian","pavilion"].includes(t.id)).map((t) => t.layout + "/" + t.tableStyle)).size,
    ).toBe(12);
  });
});
describe("server PDF export", () => {
  it("prints the fourteen distinct template designs with the same custom accent", async () => {
    const marks = vi.spyOn(PDFPage.prototype, "drawRectangle");
    try {
      expect(new Set(templates.map(template => JSON.stringify(template.rules))).size).toBe(14);
      for (const template of templates) {
        marks.mockClear();
        const bytes = await renderPdf({...draft, template:template.id, accent:"#184960"});
        expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
        for (const [x,top,width,height] of template.rules) {
          expect(marks).toHaveBeenCalledWith(expect.objectContaining({x, y:842-top-height, width, height}));
        }
      }
    } finally {
      marks.mockRestore();
    }
  }, 30000);
  it("keeps the Fakturas mark and seller identity separate and aligns the QR beside the totals", async () => {
    const text=vi.spyOn(PDFPage.prototype,"drawText");
    const images=vi.spyOn(PDFPage.prototype,"drawImage");
    const boxes=vi.spyOn(PDFPage.prototype,"drawRectangle");
    try {
      await renderPdf({...draft,mode:"dark",template:"signature",qrUrl:"https://example.org"});
      expect(images.mock.calls.some(([,box])=>box?.x===40 && box?.width===32)).toBe(true);
      for (const word of ["FAKTURAS","CREATED WITH FAKTURAS","CS","Fakturas.com"]) {
        expect(text.mock.calls.some(([content])=>content===word)).toBe(true);
      }
      const subtotal=text.mock.calls.find(([content])=>content==="Subtotal")?.[1];
      const qr=boxes.mock.calls.find(([box])=>box?.width===78 && box?.height===78)?.[0];
      expect(qr?.x).toBeLessThan(subtotal!.x!);
      expect(qr!.y!+qr!.height!).toBeGreaterThan(subtotal!.y!);
      expect(qr!.y!).toBeLessThan(subtotal!.y!);
    } finally {
      text.mockRestore();
      images.mockRestore();
      boxes.mockRestore();
    }
  });
  it("leaves space between a German total label and a large three-decimal value", async () => {
    const draw = vi.spyOn(PDFPage.prototype, "drawText");
    try {
      await renderPdf({
        ...draft, language: "de", currency: "TND",
        items: [{ ...emptyItem(), description: "Beratung", quantity: "10", price: "999999999.999" }],
      });
      const label = draw.mock.calls.find(([text]) => text === "Gesamt (TND)")?.[1];
      const amount = draw.mock.calls.find(([text, opts]) =>
        text === money(9999999999990n, "TND", "de") && opts?.y === label?.y)?.[1];
      expect(label).toBeDefined();
      expect(amount).toBeDefined();
      const endOfLabel = label!.x! + label!.font!.widthOfTextAtSize("Gesamt (TND)", label!.size!);
      expect(amount!.x! - endOfLabel).toBeGreaterThanOrEqual(13.9);
    } finally {
      draw.mockRestore();
    }
  });
  it("renders every recipient language with the selected page dimensions", async () => {
    for (const [language, title] of [["en","Invoice"], ["fr","Facture"], ["es","Factura"], ["ar","فاتورة"], ["de","Rechnung"]] as const) {
      const bytes = await renderPdf({ ...draft, language, paper: "Letter" });
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getSubject()).toBe(title);
      expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
    }
    const legacy = await PDFDocument.load(await renderPdf(draft));
    expect(legacy.getSubject()).toBe("Invoice");
    expect(legacy.getPage(0).getSize()).toEqual({ width: 595, height: 842 });
  });
  it("embeds a font and paginates long Unicode invoices", async () => {
    const bytes = await renderPdf(
      {
        ...draft,
        items: Array.from({ length: 100 }, () => ({
          ...item,
          description: "Identité visuelle — Überprüfung",
        })),
      },
      "INV-00100",
    );
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(2);
    expect(pdf.getTitle()).toContain("Crème");
  });
});
