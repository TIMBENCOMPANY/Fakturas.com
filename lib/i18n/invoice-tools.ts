import { moreTools } from "./additional-tools";
export const toolLabels = {
  en: {
    hub: "Free invoice tools", intro: "Create client documents, calculate tax and discounts, or check the margin on a sale.",
    vat: "VAT calculator", vatIntro: "Add VAT to a net amount and see the tax and total in your invoice currency.",
    discount: "Invoice discount calculator", discountIntro: "Work out a line discount and the VAT due on the reduced price.",
    amount: "Unit price before tax", quantity: "Quantity", currency: "Currency", rate: "VAT rate (%)", deduction: "Discount (%)",
    subtotal: "Subtotal", saved: "Discount amount", tax: "VAT amount", total: "Total including VAT", result: "Calculation",
    error: "Check the amounts and decimal places. Rates must be between 0 and 100. Quantity must be greater than zero.",
    example: "Worked example", vatExample: "Two units at €50 each give a subtotal of €100. With an example VAT rate of 20%, the tax is €20 and the total is €120.",
    discountExample: "Two units at €50 each give a subtotal of €100. A 10% discount reduces it to €90. At an example VAT rate of 20%, tax is €18 and the total is €108.",
    rounding: "The calculator rounds the line subtotal, discount and tax separately to the smallest unit of the selected currency. Enter the rate that applies to your invoice.",
  },
  fr: {
    hub: "Outils de facturation gratuits", intro: "Créez vos documents clients, calculez les taxes et les remises ou vérifiez votre marge.",
    vat: "Calculateur de TVA", vatIntro: "Ajoutez la TVA à un montant hors taxe et obtenez le montant TTC dans la devise de votre facture.",
    discount: "Calculateur de remise", discountIntro: "Calculez la remise sur une ligne et la TVA sur le prix réduit.",
    amount: "Prix unitaire hors taxe", quantity: "Quantité", currency: "Devise", rate: "Taux de TVA (%)", deduction: "Remise (%)",
    subtotal: "Sous-total", saved: "Montant de la remise", tax: "Montant de la TVA", total: "Total TTC", result: "Résultat",
    error: "Vérifiez les montants et les décimales. Les taux doivent être compris entre 0 et 100 et la quantité doit être positive.",
    example: "Exemple de calcul", vatExample: "Deux unités à 50 € donnent un sous-total de 100 €. Avec un taux de TVA de 20 % à titre d’exemple, la taxe est de 20 € et le total TTC de 120 €.",
    discountExample: "Deux unités à 50 € donnent 100 €. Une remise de 10 % ramène la base à 90 €. Avec un taux de TVA de 20 % à titre d’exemple, la taxe est de 18 € et le total TTC de 108 €.",
    rounding: "Le sous-total, la remise et la taxe sont arrondis séparément à la plus petite unité de la devise choisie. Saisissez le taux applicable à votre facture.",
  },
  es: {
    hub: "Herramientas de facturación gratuitas", intro: "Crea documentos para clientes, calcula impuestos y descuentos o comprueba el margen de una venta.",
    vat: "Calculadora de IVA", vatIntro: "Añade el IVA a un importe neto y consulta el impuesto y el total en la moneda de tu factura.",
    discount: "Calculadora de descuentos", discountIntro: "Calcula el descuento de una partida y el IVA sobre el precio reducido.",
    amount: "Precio unitario sin impuestos", quantity: "Cantidad", currency: "Moneda", rate: "Tipo de IVA (%)", deduction: "Descuento (%)",
    subtotal: "Subtotal", saved: "Importe del descuento", tax: "Importe del IVA", total: "Total con IVA", result: "Resultado",
    error: "Revisa los importes y los decimales. Los porcentajes deben estar entre 0 y 100 y la cantidad debe ser mayor que cero.",
    example: "Ejemplo de cálculo", vatExample: "Dos unidades a 50 € suman 100 €. Con un IVA de ejemplo del 20 %, el impuesto es de 20 € y el total de 120 €.",
    discountExample: "Dos unidades a 50 € suman 100 €. Un descuento del 10 % reduce la base a 90 €. Con un IVA de ejemplo del 20 %, el impuesto es de 18 € y el total de 108 €.",
    rounding: "El subtotal, el descuento y el impuesto se redondean por separado a la unidad mínima de la moneda elegida. Introduce el tipo aplicable a tu factura.",
  },
  de: {
    hub: "Kostenlose Rechnungstools", intro: "Erstelle Kundendokumente, berechne Steuern und Rabatte oder prüfe deine Gewinnmarge.",
    vat: "Umsatzsteuerrechner", vatIntro: "Berechne aus dem Nettopreis die Umsatzsteuer und den Bruttobetrag in deiner Rechnungswährung.",
    discount: "Rabattrechner für Rechnungen", discountIntro: "Berechne den Positionsrabatt und die Umsatzsteuer auf den reduzierten Preis.",
    amount: "Nettopreis pro Einheit", quantity: "Menge", currency: "Währung", rate: "Steuersatz (%)", deduction: "Rabatt (%)",
    subtotal: "Zwischensumme", saved: "Rabattbetrag", tax: "Umsatzsteuer", total: "Gesamtbetrag inkl. Steuer", result: "Ergebnis",
    error: "Prüfe Beträge und Nachkommastellen. Prozentsätze müssen zwischen 0 und 100 liegen und die Menge muss positiv sein.",
    example: "Rechenbeispiel", vatExample: "Zwei Einheiten zu je 50 € ergeben 100 € netto. Bei einem beispielhaften Steuersatz von 20 % kommen 20 € Steuer hinzu. Der Bruttobetrag beträgt 120 €.",
    discountExample: "Zwei Einheiten zu je 50 € ergeben 100 €. Durch 10 % Rabatt sinkt die Bemessungsgrundlage auf 90 €. Bei beispielhaften 20 % Umsatzsteuer fallen 18 € Steuer an. Der Gesamtbetrag beträgt 108 €.",
    rounding: "Zwischensumme, Rabatt und Steuer werden einzeln auf die kleinste Einheit der gewählten Währung gerundet. Gib den für deine Rechnung geltenden Steuersatz ein.",
  },
  ar: {
    hub: "أدوات مجانية للفواتير", intro: "أنشئ مستندات العملاء واحسب الضرائب والخصومات أو تحقّق من هامش الربح.",
    vat: "حاسبة ضريبة القيمة المضافة", vatIntro: "أضف الضريبة إلى المبلغ الصافي واعرض قيمة الضريبة والإجمالي بعملة الفاتورة.",
    discount: "حاسبة خصم الفاتورة", discountIntro: "احسب الخصم على البند والضريبة المستحقة على السعر بعد الخصم.",
    amount: "سعر الوحدة قبل الضريبة", quantity: "الكمية", currency: "العملة", rate: "نسبة الضريبة (%)", deduction: "الخصم (%)",
    subtotal: "المجموع الفرعي", saved: "قيمة الخصم", tax: "قيمة الضريبة", total: "الإجمالي شامل الضريبة", result: "النتيجة",
    error: "تحقق من الأرقام والمنازل العشرية. يجب أن تكون النسب بين صفر ومئة وأن تكون الكمية أكبر من صفر.",
    example: "مثال توضيحي", vatExample: "سعر وحدتين بسعر ٥٠ يورو للوحدة هو ١٠٠ يورو. عند تطبيق نسبة افتراضية قدرها ٢٠٪، تبلغ الضريبة ٢٠ يورو والإجمالي ١٢٠ يورو.",
    discountExample: "تبلغ قيمة وحدتين بسعر ٥٠ يورو للوحدة ١٠٠ يورو. يخفض خصم ١٠٪ القيمة إلى ٩٠ يورو. مع ضريبة افتراضية قدرها ٢٠٪، تبلغ الضريبة ١٨ يورو والإجمالي ١٠٨ يورو.",
    rounding: "تُقرّب قيمة البند والخصم والضريبة كلٌّ على حدة إلى أصغر وحدة للعملة المختارة. أدخل النسبة المطبقة على فاتورتك.",
  },
} as const;

export type ToolLabels = { [Key in keyof typeof toolLabels.en]: string };

export type ToolSlug = "vat-calculator" | "invoice-discount-calculator";
export const toolSlugs = ["vat-calculator", "invoice-discount-calculator", ...moreTools];
export function isToolSlug(slug: string): boolean {
  return toolSlugs.some(value => value === slug);
}
