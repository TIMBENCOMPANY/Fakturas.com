import type { Draft } from "./model";
import { documentText, type DocumentLanguage } from "./language";

const labels = {
  en: { receipt:"Receipt", proforma:"Proforma invoice", "credit-note":"Credit note", signature:"Signature", payment:"Payment details", qr:"QR link", credit:"Credit total", paid:"Amount received" },
  fr: { receipt:"Reçu", proforma:"Facture pro forma", "credit-note":"Avoir", signature:"Signature", payment:"Coordonnées de paiement", qr:"Lien QR", credit:"Montant de l’avoir", paid:"Montant reçu" },
  es: { receipt:"Recibo", proforma:"Factura proforma", "credit-note":"Nota de crédito", signature:"Firma", payment:"Datos de pago", qr:"Enlace QR", credit:"Crédito total", paid:"Importe recibido" },
  ar: { receipt:"إيصال", proforma:"فاتورة أولية", "credit-note":"إشعار دائن", signature:"التوقيع", payment:"تفاصيل الدفع", qr:"رابط رمز الاستجابة السريعة", credit:"إجمالي الرصيد الدائن", paid:"المبلغ المستلم" },
  de: { receipt:"Quittung", proforma:"Proformarechnung", "credit-note":"Gutschrift", signature:"Unterschrift", payment:"Zahlungsdaten", qr:"QR-Link", credit:"Gutschriftbetrag", paid:"Erhaltener Betrag" },
};
export const printLabels = (lang: DocumentLanguage) => labels[lang];
export function documentTitle(d: Pick<Draft,"kind"|"documentType">, lang: DocumentLanguage) {
  return d.documentType ? labels[lang][d.documentType] : documentText(lang)(d.kind === "quote" ? "Quote" : "Invoice");
}
export function totalTitle(d: Draft, lang: DocumentLanguage) {
  if (d.documentType === "receipt") return labels[lang].paid;
  if (d.documentType === "credit-note") return labels[lang].credit;
  return documentText(lang)("Total");
}
export const displaysDueDate = (d: Draft) => d.documentType !== "receipt" && d.documentType !== "credit-note";

export function qrTarget(value: string | undefined) {
  if (!value || value.length > 240 || !/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password || url.href.length > 240 ? null : url.href;
  } catch { return null; }
}

/** Accept the static 8-bit RGB(A) PNG produced by the local upload control. */
export function logoPng(value: string) {
  const prefix = "data:image/png;base64,";
  if (typeof value !== "string" || !value.startsWith(prefix) || value.length > prefix.length + 29336) throw Error("Invalid logo.");
  const data = Uint8Array.from(atob(value.slice(prefix.length)), ch => ch.charCodeAt(0));
  if (data.length < 45 || data.length > 22000 || ![137,80,78,71,13,10,26,10].every((v,i) => data[i] === v)) throw Error("Invalid logo.");
  const view = new DataView(data.buffer);
  const width = view.getUint32(16), height = view.getUint32(20);
  if (view.getUint32(8) !== 13 || !width || !height || width > 256 || height > 256 ||
      data[24] !== 8 || ![2,6].includes(data[25]) || data[26] || data[27] || data[28]) throw Error("Unsupported logo format.");
  const compressed: Uint8Array[] = [];
  let offset = 8;
  while (offset + 12 <= data.length) {
    const length = view.getUint32(offset);
    const kind = String.fromCharCode(...data.subarray(offset + 4, offset + 8));
    const end = offset + length + 12;
    if (end > data.length || (offset === 8 ? kind !== "IHDR" : !["IDAT","IEND","pHYs","sRGB","gAMA","cHRM"].includes(kind))) throw Error("Unsupported PNG chunk.");
    if (kind === "IDAT") compressed.push(data.subarray(offset+8,end-4));
    if (kind === "IEND") {
      if (end !== data.length || length || !compressed.length) throw Error("Invalid logo.");
      return {data, compressed, decodedSize:height * (1 + width * (data[25] === 6 ? 4 : 3))};
    }
    offset = end;
  }
  throw Error("Incomplete logo.");
}
