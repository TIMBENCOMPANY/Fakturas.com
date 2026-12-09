import { navigation, workspaceLanguage } from "@/lib/i18n/navigation";

export type DocumentLanguage = keyof typeof navigation;

export const languageNames = { en: "English", fr: "Français", es: "Español", ar: "العربية", de: "Deutsch" } as const;
const languageIndex = { en: 0, fr: 1, es: 2, ar: 3, de: 4 } as const;

const messages = {
  "Issued by": ["Issued by","Émis par","Emitido por","صادر عن","Ausgestellt von"],
  "Billed to": ["Billed to","Facturé à","Facturado a","الجهة المفوترة","Rechnungsempfänger"],
  "Created with Fakturas": ["Created with Fakturas","Créé avec Fakturas","Creado con Fakturas","أُنشئ باستخدام Fakturas","Erstellt mit Fakturas"],
  "Invoice": ["Invoice","Facture","Factura","فاتورة","Rechnung"],
  "Quote": ["Quote","Devis","Presupuesto","عرض سعر","Angebot"],
  "Draft": ["Draft","Brouillon","Borrador","مسودة","Entwurf"],
  "Document settings": ["Document settings","Paramètres du document","Configuración del documento","إعدادات المستند","Dokumenteinstellungen"],
  "Document type": ["Document type","Type de document","Tipo de documento","نوع المستند","Dokumenttyp"],
  "Currency": ["Currency","Devise","Moneda","العملة","Währung"],
  "Issue date": ["Issue date","Date d’émission","Fecha de emisión","تاريخ الإصدار","Ausstellungsdatum"],
  "Due date": ["Due date","Date d’échéance","Fecha de vencimiento","تاريخ الاستحقاق","Fälligkeitsdatum"],
  "Valid until": ["Valid until","Valable jusqu’au","Válido hasta","صالح حتى","Gültig bis"],
  "Template": ["Template","Modèle","Plantilla","القالب","Vorlage"],
  "Accent color": ["Accent color","Couleur d’accent","Color de acento","لون التمييز","Akzentfarbe"],
  "Document language": ["Document language","Langue du document","Idioma del documento","لغة المستند","Dokumentsprache"],
  "Paper size": ["Paper size","Format du papier","Tamaño del papel","حجم الورق","Papierformat"],
  "Business and client": ["Business and client","Entreprise et client","Empresa y cliente","الشركة والعميل","Unternehmen und Kunde"],
  "Use a saved client": ["Use a saved client","Utiliser un client enregistré","Usar un cliente guardado","استخدام عميل محفوظ","Gespeicherten Kunden verwenden"],
  "Select client": ["Select client","Choisir un client","Seleccionar cliente","اختر عميلاً","Kunden auswählen"],
  "Business name": ["Business name","Nom de l’entreprise","Nombre de la empresa","اسم الشركة","Unternehmensname"],
  "Client name": ["Client name","Nom du client","Nombre del cliente","اسم العميل","Kundenname"],
  "Business address and tax ID": ["Business address and tax ID","Adresse et identifiant fiscal de l’entreprise","Dirección e identificación fiscal de la empresa","عنوان الشركة ورقمها الضريبي","Firmenanschrift und Steuernummer"],
  "Client address and tax ID": ["Client address and tax ID","Adresse et identifiant fiscal du client","Dirección e identificación fiscal del cliente","عنوان العميل ورقمه الضريبي","Kundenanschrift und Steuernummer"],
  "Client email": ["Client email","Adresse e-mail du client","Correo del cliente","بريد العميل الإلكتروني","E-Mail des Kunden"],
  "Line items": ["Line items","Lignes du document","Conceptos","بنود المستند","Positionen"],
  "Description": ["Description","Description","Descripción","الوصف","Beschreibung"],
  "Quantity": ["Quantity","Quantité","Cantidad","الكمية","Menge"],
  "Unit price": ["Unit price","Prix unitaire","Precio unitario","سعر الوحدة","Stückpreis"],
  "Discount %": ["Discount %","Remise %","Descuento %","الخصم ٪","Rabatt %"],
  "VAT %": ["VAT %","TVA %","IVA %","ضريبة القيمة المضافة ٪","MwSt. %"],
  "Remove item": ["Remove item","Supprimer la ligne","Quitar concepto","إزالة البند","Position entfernen"],
  "+ Add item": ["+ Add item","+ Ajouter une ligne","+ Añadir concepto","+ إضافة بند","+ Position hinzufügen"],
  "Add product or service": ["Add product or service","Ajouter un produit ou service","Añadir producto o servicio","إضافة منتج أو خدمة","Produkt oder Leistung hinzufügen"],
  "Select from catalog": ["Select from catalog","Choisir dans le catalogue","Seleccionar del catálogo","اختر من الكتالوج","Aus Katalog wählen"],
  "Notes": ["Notes","Notes","Notas","ملاحظات","Anmerkungen"],
  "Payment instructions or terms": ["Payment instructions or terms","Instructions ou conditions de paiement","Instrucciones o condiciones de pago","تعليمات الدفع أو شروطه","Zahlungshinweise oder Bedingungen"],
  "Save draft": ["Save draft","Enregistrer le brouillon","Guardar borrador","حفظ المسودة","Entwurf speichern"],
  "Preparing…": ["Preparing…","Préparation…","Preparando…","جارٍ التحضير…","Wird vorbereitet…"],
  "Issue invoice": ["Issue invoice","Émettre la facture","Emitir factura","إصدار الفاتورة","Rechnung ausstellen"],
  "Issue quote": ["Issue quote","Émettre le devis","Emitir presupuesto","إصدار عرض السعر","Angebot ausstellen"],
  "Download PDF": ["Download PDF","Télécharger le PDF","Descargar PDF","تنزيل PDF","PDF herunterladen"],
  "Live preview": ["Live preview","Aperçu en direct","Vista previa","معاينة مباشرة","Live-Vorschau"],
  "View live preview ↓": ["View live preview ↓","Voir l’aperçu ↓","Ver vista previa ↓","عرض المعاينة ↓","Zur Vorschau ↓"],
  "Back to editor ↑": ["Back to editor ↑","Retour à l’éditeur ↑","Volver al editor ↑","العودة إلى المحرر ↑","Zur Bearbeitung ↑"],
  "Document preview": ["Document preview","Aperçu du document","Vista previa del documento","معاينة المستند","Dokumentvorschau"],
  "Your business": ["Your business","Votre entreprise","Tu empresa","شركتك","Ihr Unternehmen"],
  "Issued": ["Issued","Émis le","Emisión","تاريخ الإصدار","Ausgestellt"],
  "From": ["From","Émetteur","Emisor","المرسل","Absender"],
  "Bill to": ["Bill to","Destinataire","Facturar a","العميل","Empfänger"],
  "Item": ["Item","Article","Concepto","البند","Position"],
  "Qty": ["Qty","Qté","Cant.","الكمية","Menge"],
  "Amount": ["Amount","Montant","Importe","المبلغ","Betrag"],
  "Line item": ["Line item","Ligne","Concepto","بند","Position"],
  "Subtotal": ["Subtotal","Sous-total","Subtotal","المجموع الفرعي","Zwischensumme"],
  "Discount": ["Discount","Remise","Descuento","خصم","Rabatt"],
  "VAT": ["VAT","TVA","IVA","ضريبة","MwSt."],
  "Total": ["Total","Total","Total","الإجمالي","Gesamt"],
  "Created with FAKTURAS": ["Created with FAKTURAS","Créé avec FAKTURAS","Creado con FAKTURAS","أُنشئ باستخدام FAKTURAS","Erstellt mit FAKTURAS"],
  "Invoice generator": ["Invoice generator","Générateur de factures","Generador de facturas","منشئ الفواتير","Rechnungsgenerator"],
  "Sign in": ["Sign in","Se connecter","Iniciar sesión","تسجيل الدخول","Anmelden"],
  "Customize your invoice, check the preview and download a PDF.": ["Customize your invoice, check the preview and download a PDF.","Personnalisez votre facture, vérifiez l’aperçu et téléchargez le PDF.","Personaliza la factura, revisa la vista previa y descarga el PDF.","خصّص فاتورتك وراجع المعاينة ثم نزّل ملف PDF.","Passen Sie Ihre Rechnung an, prüfen Sie die Vorschau und laden Sie das PDF herunter."],
  "Documents": ["Documents","Documents","Documentos","المستندات","Dokumente"],
  "New invoice": ["New invoice","Nouvelle facture","Nueva factura","فاتورة جديدة","Neue Rechnung"],
  "New quote": ["New quote","Nouveau devis","Nuevo presupuesto","عرض سعر جديد","Neues Angebot"],
  "Edit invoice": ["Edit invoice","Modifier la facture","Editar factura","تعديل الفاتورة","Rechnung bearbeiten"],
  "Edit quote": ["Edit quote","Modifier le devis","Editar presupuesto","تعديل عرض السعر","Angebot bearbeiten"],
  "Issued documents keep a permanent copy of these details.": ["Issued documents keep a permanent copy of these details.","Les documents émis conservent une copie définitive de ces informations.","Los documentos emitidos conservan una copia permanente de estos datos.","تُحفظ نسخة ثابتة من هذه التفاصيل عند الإصدار.","Ausgestellte Dokumente bewahren diese Angaben dauerhaft auf."],
  "Editing permission is required to issue documents.": ["Editing permission is required to issue documents.","Un droit de modification est nécessaire pour émettre des documents.","Necesitas permiso de edición para emitir documentos.","يتطلب إصدار المستندات صلاحية التعديل.","Zum Ausstellen von Dokumenten ist eine Bearbeitungsberechtigung erforderlich."],
  "Language": ["Language","Langue","Idioma","اللغة","Sprache"],
  "Enable AI drafting for this workspace": ["Enable AI drafting for this workspace","Activer la rédaction assistée pour cet espace","Activar la redacción con IA en este espacio","تفعيل الصياغة بالذكاء الاصطناعي لمساحة العمل","KI-Entwürfe im Arbeitsbereich aktivieren"],
  "Disable AI drafting for this workspace": ["Disable AI drafting for this workspace","Désactiver la rédaction assistée pour cet espace","Desactivar la redacción con IA en este espacio","إيقاف الصياغة بالذكاء الاصطناعي لمساحة العمل","KI-Entwürfe im Arbeitsbereich deaktivieren"],
  "Check the document details and try again.": ["Check the document details and try again.","Vérifiez les informations et réessayez.","Revisa los datos y vuelve a intentarlo.","راجع تفاصيل المستند وحاول مجددًا.","Prüfen Sie die Dokumentangaben und versuchen Sie es erneut."],
  "Could not save the draft.": ["Could not save the draft.","Impossible d’enregistrer le brouillon.","No se pudo guardar el borrador.","تعذر حفظ المسودة.","Der Entwurf konnte nicht gespeichert werden."],
} as const satisfies Record<string, readonly [string, string, string, string, string]>;

export function documentLanguage(value: unknown): DocumentLanguage {
  return workspaceLanguage(typeof value === "string" ? value : "en");
}

export function documentText(value?: unknown) {
  const index = languageIndex[documentLanguage(value)];
  return (key: keyof typeof messages) => messages[key][index];
}

export function documentDate(value: string, language: DocumentLanguage) {
  const time = Date.parse(value);
  return Number.isFinite(time)
    ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(time)
    : value;
}

// Keep the wire representation decimal and exact while accepting local keyboards.
export function documentDecimal(value: string, language: DocumentLanguage) {
  const normalized = value.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/٫/g, ".");
  return ["fr", "es", "de"].includes(language) ? normalized.replace(/,/g, ".") : normalized;
}
