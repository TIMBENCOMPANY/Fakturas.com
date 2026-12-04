import type { DocumentLanguage } from "./language";
import { languageNames } from "./language";
import { templates } from "./templates";
import { displaysDueDate, logoPng, qrTarget } from "./document-style";

export const currencies = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  CHF: 2,
  JPY: 0,
  KWD: 3,
  BHD: 3,
  TND: 3,
  AED: 2,
  SAR: 2,
  TRY: 2,
  INR: 2,
  MAD: 2,
  SEK: 2,
  NOK: 2,
  PLN: 2,
  MXN: 2,
  BRL: 2,
  CNY: 2,
} as const;
export type Currency = keyof typeof currencies;
export type Item = {
  description: string;
  quantity: string;
  price: string;
  discount: string;
  vat: string;
};
export type Draft = {
  originalDocumentId?: string;
  originalNumber?: string;
  mode?: "light" | "dark" | "eco";
  logo?: string;
  signature?: string;
  paymentDetails?: string;
  qrUrl?: string;
  documentType?: "receipt" | "proforma" | "credit-note";
  language?: DocumentLanguage;
  paper?: "A4" | "Letter";
  kind: "invoice" | "quote";
  seller: string;
  sellerAddress: string;
  client: string;
  clientAddress: string;
  email: string;
  currency: Currency;
  date: string;
  due: string;
  template: string;
  accent: string;
  notes: string;
  items: Item[];
};
export const emptyItem = (): Item => ({
  description: "",
  quantity: "1",
  price: "0",
  discount: "0",
  vat: "0",
});
export function emptyDraft(): Draft {
  const now = new Date();
  return {
    kind: "invoice",
    seller: "",
    sellerAddress: "",
    client: "",
    clientAddress: "",
    email: "",
    currency: "USD",
    date: now.toISOString().slice(0, 10),
    due: new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10),
    template: "signature",
    accent: templates[0].accent,
    notes: "",
    items: [emptyItem()],
  };
}
function decimal(value: string, digits: number, cap: bigint) {
  if (typeof value !== "string" || !/^\d{1,10}(\.\d+)?$/.test(value))
    throw Error("Enter a non-negative decimal amount.");
  const [whole, part = ""] = value.split(".");
  if (part.length > digits) throw Error("Too many decimal places.");
  const result = BigInt(whole + part.padEnd(digits, "0"));
  if (result > cap) throw Error("Amount exceeds the supported range.");
  return result;
}
const round = (n: bigint, d: bigint) => (n + d / 2n) / d;
export function calculate(items: Item[], currency: Currency) {
  if (
    !Object.hasOwn(currencies, currency) ||
    !Array.isArray(items) ||
    !items.length ||
    items.length > 100
  )
    throw Error("Choose a supported currency and 1–100 line items.");
  let subtotal = 0n,
    discount = 0n,
    vat = 0n;
  const lines = items.map((item) => {
    const quantity = decimal(item.quantity, 3, 999999999n);
    if (!quantity) throw Error("Quantity must be greater than zero.");
    const price = decimal(item.price, currencies[currency], 999999999999n);
    const gross = round(quantity * price, 1000n);
    const deducted = round(gross * decimal(item.discount, 2, 10000n), 10000n);
    const tax = round(
      (gross - deducted) * decimal(item.vat, 2, 10000n),
      10000n,
    );
    subtotal += gross;
    discount += deducted;
    vat += tax;
    return gross - deducted + tax;
  });
  const total = subtotal - discount + vat;
  if (subtotal > 9999999999999n || total > 9999999999999n)
    throw Error("Document total exceeds the supported range.");
  return { subtotal, discount, vat, total, lines };
}
export function money(minor: bigint, currency: Currency, locale = "en") {
  const digits = currencies[currency];
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  if (!digits) return format.format(minor);
  const unit = 10n ** BigInt(digits);
  const magnitude = minor < 0n ? -minor : minor;
  const fraction = new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumIntegerDigits: digits,
  }).format(magnitude % unit);
  const whole = minor < 0n && magnitude < unit ? -0 : minor / unit;
  return format
    .formatToParts(whole)
    .map((part) => (part.type === "fraction" ? fraction : part.value))
    .join("");
}
export function validateDraft(d: Draft) {
  if (
    !d ||
    typeof d !== "object" ||
    !["invoice", "quote"].includes(d.kind) ||
    (d.mode !== undefined && !["light","dark","eco"].includes(d.mode)) ||
    (d.documentType !== undefined && (d.kind !== "invoice" || !["receipt","proforma","credit-note"].includes(d.documentType))) ||
    (d.language !== undefined && !Object.hasOwn(languageNames, d.language)) ||
    (d.paper !== undefined && !["A4", "Letter"].includes(d.paper)) ||
    !templates.some((t) => t.id === d.template) ||
    !/^#[0-9A-Fa-f]{6}$/.test(d.accent)
  )
    throw Error("Choose a valid document style.");
  const text = (s: string, max: number, required = false) =>
    typeof s === "string" &&
    (!required || !!s.trim()) &&
    s.length <= max &&
    !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(s);
  if (
    (d.signature !== undefined && !text(d.signature, 100)) ||
    (d.paymentDetails !== undefined && !text(d.paymentDetails, 600)) ||
    (d.qrUrl !== undefined && (typeof d.qrUrl !== "string" || (d.qrUrl !== "" && !qrTarget(d.qrUrl)))) ||
    (d.logo !== undefined && typeof d.logo !== "string") ||
    !text(d.seller, 120, true) ||
    !text(d.client, 120, true) ||
    !text(d.sellerAddress, 600) ||
    !text(d.clientAddress, 600) ||
    !text(d.notes, 1200) ||
    !text(d.email, 254) ||
    (d.email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(d.email))
  )
    throw Error("Check the business, client, address and email fields.");
  if (d.logo) logoPng(d.logo);
  const isDate = (s: string) =>
    typeof s === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
  if (!isDate(d.date) || (displaysDueDate(d) && (!isDate(d.due) || d.due < d.date)))
    throw Error("Enter valid issue and due dates in chronological order.");
  const totals = calculate(d.items, d.currency);
  if (d.items.some((i) => !text(i.description, 200, true)))
    throw Error("Describe each line item.");
  return totals;
}
