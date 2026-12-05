"use client";
import {useCalculatorMeasurement} from "./use-calculator-measurement";

import { useState } from "react";
import { calculate, emptyItem, money, type Currency } from "@/lib/documents/model";
import { CurrencyOptions } from "@/lib/documents/currency-options";
import type { PublicLanguage } from "@/lib/i18n/public-site";
import type { ToolLabels, ToolSlug } from "@/lib/i18n/invoice-tools";

function decimalInput(value: string, lang: PublicLanguage) {
  const decimal = new Intl.NumberFormat(lang)
    .formatToParts(1.1).find(part => part.type === "decimal")?.value ?? ".";
  return value.trim()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace("٫", ".")
    .replace(decimal, ".");
}

type Props = { lang: PublicLanguage; labels: ToolLabels; tool: ToolSlug };

export function Calculator({ lang, labels, tool }: Props) {
  const [price, setPrice] = useState("50");
  const [quantity, setQuantity] = useState("2");
  const [vat, setVat] = useState("20");
  const [discount, setDiscount] = useState("10");
  const [currency, setCurrency] = useState<Currency>("EUR");
  const hasDiscount = tool === "invoice-discount-calculator";
  let totals: ReturnType<typeof calculate> | undefined;
  try {
    totals = calculate([{
      ...emptyItem(),
      price: decimalInput(price, lang),
      quantity: decimalInput(quantity, lang),
      vat: decimalInput(vat, lang),
      discount: hasDiscount ? decimalInput(discount, lang) : "0",
    }], currency);
  } catch {
    // Omit totals while the inputs are incomplete or outside the supported range.
  }

  const markEdit = useCalculatorMeasurement(Boolean(totals), tool);
  return <div className="mk-calculator" onChangeCapture={markEdit}>
    <div className="mk-tool-fields">
      <label>{labels.currency}<select value={currency} onChange={event => setCurrency(event.target.value as Currency)}>
        <CurrencyOptions locale={lang}/>
      </select></label>
      <label>{labels.amount}<input inputMode="decimal" value={price} onChange={event => setPrice(event.target.value)} /></label>
      <label>{labels.quantity}<input inputMode="decimal" value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
      {hasDiscount && <label>{labels.deduction}<input inputMode="decimal" value={discount} onChange={event => setDiscount(event.target.value)} /></label>}
      <label>{labels.rate}<input inputMode="decimal" value={vat} onChange={event => setVat(event.target.value)} /></label>
    </div>
    <section className="mk-tool-result" aria-label={labels.result} aria-live="polite" aria-atomic="true">
      <h2>{labels.result}</h2>
      {totals ? <dl>
        <div><dt>{labels.subtotal}</dt><dd>{money(totals.subtotal,currency,lang)}</dd></div>
        {hasDiscount && <div><dt>{labels.saved}</dt><dd>{money(totals.discount,currency,lang)}</dd></div>}
        <div><dt>{labels.tax}</dt><dd>{money(totals.vat,currency,lang)}</dd></div>
        <div className="mk-tool-total"><dt>{labels.total}</dt><dd>{money(totals.total,currency,lang)}</dd></div>
      </dl> : <p>{labels.error}</p>}
    </section>
  </div>;
}
