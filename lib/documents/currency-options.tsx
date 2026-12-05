import { currencies } from "./model";

// Retain the ISO code so currencies sharing a symbol remain distinguishable.
export function CurrencyOptions({ locale }: { locale: string }) {
  const names = new Intl.DisplayNames([locale], { type: "currency" });
  return Object.keys(currencies).map(code => {
    const symbol = new Intl.NumberFormat(locale, {
      style: "currency", currency: code, currencyDisplay: "narrowSymbol",
    }).formatToParts(0).find(part => part.type === "currency")?.value;
    const name = names.of(code);
    const label = [code, symbol, name].filter((value, i, parts) => value && parts.indexOf(value) === i).join(" · ");
    return <option key={code} value={code} dir="auto">{label}</option>;
  });
}
