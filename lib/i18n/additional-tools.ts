import type {PublicLanguage} from "./public-site";

export const documentTools = {
  "quote-generator":"quote", "receipt-generator":"receipt", "proforma-invoice-generator":"proforma",
  "credit-note-generator":"credit-note",
} as const;
export const businessTools = ["sales-tax-calculator","profit-margin-calculator"] as const;
export const moreTools = [...Object.keys(documentTools), ...businessTools];
export function documentKind(slug:string) {
  return Object.hasOwn(documentTools,slug) ? documentTools[slug as keyof typeof documentTools] : undefined;
}
type Text = readonly [title:string, intro:string, guidance:string];
type Names = keyof typeof documentTools | (typeof businessTools)[number];
const pages: Record<PublicLanguage, Record<Names,Text>> = {
 en:{
 "quote-generator":["Quote generator","Prepare an itemized price offer before work begins.","Set an expiry date and add the scope and payment terms for your client."],
 "receipt-generator":["Receipt generator","Create a receipt for funds already received.","Enter the amount received and use payment details to record the method and transaction reference."],
 "proforma-invoice-generator":["Proforma invoice generator","Prepare a preliminary invoice to share quantities and expected prices.","Review the currency, delivery assumptions and taxes with your client before issuing a final invoice."],
 "credit-note-generator":["Credit note generator","Document a credit against a previous invoice.","Enter the credited quantities as positive amounts. Include the original invoice reference and the reason for the adjustment in the notes."],
 "sales-tax-calculator":["Sales tax calculator","Calculate sales tax on a taxable sale in the selected currency.","Enter your applicable rate. A taxable sale of 100 at 8.25% gives 8.25 in tax and 108.25 in total."],
 "profit-margin-calculator":["Profit margin calculator","Calculate gross profit and gross margin from selling price and cost.","Gross profit is selling price minus cost. Divide gross profit by selling price for margin. A sale of 100 with a cost of 70 has a 30% margin."]},
 fr:{
 "quote-generator":["Générateur de devis","Préparez une offre de prix détaillée avant de commencer une prestation.","Fixez une date de validité et précisez les prestations et les conditions de paiement."],
 "receipt-generator":["Générateur de reçus","Établissez un reçu pour un paiement déjà encaissé.","Indiquez le montant reçu, le mode de paiement et la référence de la transaction."],
 "proforma-invoice-generator":["Générateur de factures pro forma","Présentez les quantités et les prix prévus sur une facture provisoire.","Confirmez la devise, les conditions de livraison et les taxes avant de facturer."],
 "credit-note-generator":["Générateur d’avoirs","Documentez un crédit relatif à une facture antérieure.","Saisissez les quantités créditées en valeurs positives. Indiquez la facture d’origine et le motif dans les notes."],
 "sales-tax-calculator":["Calculateur de taxe de vente","Calculez la taxe sur une vente imposable dans la devise choisie.","Saisissez le taux applicable. Une vente de 100 à 8,25 % donne une taxe de 8,25 et un total de 108,25."],
 "profit-margin-calculator":["Calculateur de marge brute","Calculez le bénéfice brut et son pourcentage du prix de vente.","Soustrayez le coût du prix de vente, puis divisez le résultat par le prix de vente. Un prix de 100 et un coût de 70 donnent une marge de 30 %."]},
 es:{
 "quote-generator":["Generador de presupuestos","Prepara una oferta de precios detallada antes de empezar el trabajo.","Fija una fecha de validez e indica el alcance y las condiciones de pago."],
 "receipt-generator":["Generador de recibos","Crea un recibo por un pago ya recibido.","Anota el importe recibido, el método de pago y la referencia de la transacción."],
 "proforma-invoice-generator":["Generador de facturas proforma","Prepara una factura preliminar con las cantidades y los precios previstos.","Confirma la moneda, la entrega y los impuestos antes de emitir la factura definitiva."],
 "credit-note-generator":["Generador de notas de crédito","Documenta un abono correspondiente a una factura anterior.","Introduce cantidades positivas. Incluye en las notas la referencia de la factura original y el motivo del ajuste."],
 "sales-tax-calculator":["Calculadora del impuesto sobre ventas","Calcula el impuesto sobre una venta en la moneda elegida.","Introduce el tipo aplicable. Una venta de 100 al 8,25 % genera 8,25 de impuesto y un total de 108,25."],
 "profit-margin-calculator":["Calculadora de margen bruto","Calcula el beneficio bruto y el margen a partir del precio de venta y el coste.","Resta el coste al precio de venta y divide el resultado por el precio de venta. Con precio de 100 y coste de 70, el margen es del 30 %."]},
 ar:{
 "quote-generator":["منشئ عروض الأسعار","أعدّ عرض أسعار مفصّلًا قبل بدء العمل.","حدّد تاريخ انتهاء العرض ونطاق العمل وشروط الدفع للعميل."],
 "receipt-generator":["منشئ إيصالات الدفع","أنشئ إيصالًا لمبلغ استلمته بالفعل.","أدخل المبلغ المستلم وطريقة الدفع ومرجع المعاملة ضمن تفاصيل الدفع."],
 "proforma-invoice-generator":["منشئ الفواتير الأولية","أعدّ فاتورة أولية توضح الكميات والأسعار المتوقعة.","راجع العملة وشروط التسليم والضرائب مع عميلك قبل إصدار الفاتورة النهائية."],
 "credit-note-generator":["منشئ الإشعارات الدائنة","وثّق رصيدًا دائنًا مرتبطًا بفاتورة سابقة.","أدخل الكميات الدائنة بقيم موجبة وأضف مرجع الفاتورة الأصلية وسبب التعديل في الملاحظات."],
 "sales-tax-calculator":["حاسبة ضريبة المبيعات","احسب ضريبة المبيعات على مبلغ خاضع للضريبة بالعملة المختارة.","أدخل النسبة المطبقة. عند بيع بقيمة ١٠٠ ونسبة ٨٫٢٥٪ تكون الضريبة ٨٫٢٥ والإجمالي ١٠٨٫٢٥."],
 "profit-margin-calculator":["حاسبة هامش الربح","احسب إجمالي الربح وهامشه من سعر البيع والتكلفة.","اطرح التكلفة من سعر البيع ثم اقسم الربح على سعر البيع. إذا كان السعر ١٠٠ والتكلفة ٧٠ فالهامش ٣٠٪."]},
 de:{
 "quote-generator":["Angebotsgenerator","Erstelle vor Projektbeginn ein Angebot mit einzelnen Positionen.","Lege die Gültigkeitsdauer fest und beschreibe den Leistungsumfang und die Zahlungsbedingungen."],
 "receipt-generator":["Quittungsgenerator","Erstelle eine Quittung für eine bereits erhaltene Zahlung.","Trage den erhaltenen Betrag, die Zahlungsart und die Transaktionsreferenz ein."],
 "proforma-invoice-generator":["Proformarechnung erstellen","Stelle Mengen und voraussichtliche Preise in einer vorläufigen Rechnung dar.","Stimme Währung, Lieferbedingungen und Steuern vor der endgültigen Rechnung ab."],
 "credit-note-generator":["Gutschrift erstellen","Dokumentiere eine Gutschrift zu einer früheren Rechnung.","Gib die gutgeschriebenen Mengen als positive Werte ein. Ergänze Rechnungsnummer und Grund der Korrektur in den Notizen."],
 "sales-tax-calculator":["Verkaufssteuerrechner","Berechne die Verkaufssteuer auf einen steuerpflichtigen Umsatz in der gewählten Währung.","Gib den geltenden Satz ein. Bei 100 und 8,25 % entstehen 8,25 Steuer und ein Gesamtbetrag von 108,25."],
 "profit-margin-calculator":["Gewinnmargenrechner","Berechne Bruttogewinn und Marge anhand von Verkaufspreis und Kosten.","Ziehe die Kosten vom Verkaufspreis ab und teile das Ergebnis durch den Verkaufspreis. Bei 100 Umsatz und 70 Kosten beträgt die Marge 30 %."]}
};
export function extraTool(lang:PublicLanguage,slug:string) {
 return Object.hasOwn(pages[lang],slug) ? pages[lang][slug as Names] : undefined;
}
