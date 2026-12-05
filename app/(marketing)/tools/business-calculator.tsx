"use client";
import {useCalculatorMeasurement} from "./use-calculator-measurement";
import {useState} from "react";
import {documentDecimal} from "@/lib/documents/language";
import {money,type Currency} from "@/lib/documents/model";
import { CurrencyOptions } from "@/lib/documents/currency-options";
import {salesTax,profitMargin,marginPercent} from "@/lib/documents/business-math";
import {toolLabels} from "@/lib/i18n/invoice-tools";
import type {PublicLanguage} from "@/lib/i18n/public-site";

export type BusinessTool = "sales-tax-calculator" | "profit-margin-calculator";
const terms = {
  en:["Price before tax","Sales tax rate (%)","Sales tax","Total including tax","Revenue","Cost","Profit","Profit margin","Undefined at zero revenue","Check the amounts and currency precision. Enter a tax rate from 0 to 100, with up to four decimal places.","Enter non-negative revenue and cost using the currency’s decimal precision."],
  fr:["Prix hors taxe","Taux de taxe (%)","Taxe de vente","Total TTC","Chiffre d’affaires","Coût","Bénéfice","Marge bénéficiaire","Indéfinie si le chiffre d’affaires est nul","Vérifiez les montants et les décimales de la devise. Le taux doit être compris entre 0 et 100, avec quatre décimales au maximum.","Saisissez un chiffre d’affaires et un coût positifs ou nuls en respectant les décimales de la devise."],
  es:["Precio antes de impuestos","Tipo impositivo (%)","Impuesto sobre ventas","Total con impuestos","Ingresos","Coste","Beneficio","Margen de beneficio","Indefinido con ingresos cero","Comprueba los importes y los decimales de la moneda. Introduce un tipo de 0 a 100 con hasta cuatro decimales.","Introduce ingresos y costes no negativos respetando los decimales de la moneda."],
  ar:["السعر قبل الضريبة","نسبة ضريبة المبيعات (%)","ضريبة المبيعات","الإجمالي شامل الضريبة","الإيرادات","التكلفة","الربح","هامش الربح","غير معرّف عند انعدام الإيرادات","تحقق من المبالغ والمنازل العشرية للعملة. أدخل نسبة بين صفر ومئة بأربع منازل عشرية كحد أقصى.","أدخل إيرادات وتكلفة غير سالبتين وفق عدد المنازل العشرية للعملة."],
  de:["Preis ohne Steuer","Verkaufssteuersatz (%)","Verkaufssteuer","Gesamtbetrag mit Steuer","Umsatz","Kosten","Gewinn","Gewinnmarge","Bei null Umsatz nicht definiert","Prüfe die Beträge und die Nachkommastellen der Währung. Gib einen Steuersatz von 0 bis 100 mit höchstens vier Nachkommastellen ein.","Gib nichtnegative Umsätze und Kosten mit den Nachkommastellen der Währung ein."],
} as const;

export function BusinessCalculator({lang,tool}:{lang:PublicLanguage;tool:BusinessTool}) {
  return <BusinessForm key={tool} lang={lang} tool={tool}/>;
}

function BusinessForm({lang,tool}:{lang:PublicLanguage;tool:BusinessTool}) {
  const taxTool = tool==="sales-tax-calculator";
  const [currency,setCurrency]=useState<Currency>("EUR");
  const [amount,setAmount]=useState("100");
  const [second,setSecond]=useState(taxTool?"8":"60");
  const [netLabel,rateLabel,taxLabel,totalLabel,revenueLabel,costLabel,profitLabel,marginLabel,undefinedLabel,taxError,marginError]=terms[lang];
  const common=toolLabels[lang];
  const display=(v:bigint)=>money(v,currency,lang);
  let rows:[string,string][]=[];
  try {
    const firstValue=documentDecimal(amount.trim(),lang), secondValue=documentDecimal(second.trim(),lang);
    if(taxTool){
      const result=salesTax(firstValue,secondValue,currency);
      rows=[[netLabel,display(result.net)],[taxLabel,display(result.tax)],[totalLabel,display(result.total)]];
    }else{
      const result=profitMargin(firstValue,secondValue,currency);
      rows=[[profitLabel,display(result.profit)],[marginLabel,result.marginBps===null?undefinedLabel:marginPercent(result.marginBps,lang)]];
    }
  } catch { /* Incomplete or invalid values suppress the previous result. */ }
  const markEdit = useCalculatorMeasurement(rows.length > 0, tool);
  return <div className="mk-calculator" onChangeCapture={markEdit}>
    <div className="mk-tool-fields">
      <label>{common.currency}<select value={currency} onChange={e=>setCurrency(e.target.value as Currency)}><CurrencyOptions locale={lang}/></select></label>
      <label>{taxTool?netLabel:revenueLabel}<input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
      <label>{taxTool?rateLabel:costLabel}<input inputMode="decimal" value={second} onChange={e=>setSecond(e.target.value)}/></label>
    </div>
    <section className="mk-tool-result" aria-label={common.result} aria-live="polite" aria-atomic="true"><h2>{common.result}</h2>
      {rows.length?<dl>{rows.map(([label,value],i)=><div key={label} className={i===rows.length-1?"mk-tool-total":undefined}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>:<p>{taxTool?taxError:marginError}</p>}
    </section>
  </div>;
}
