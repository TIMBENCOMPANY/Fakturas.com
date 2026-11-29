import type { PublicLanguage } from "./public-site";

type Terms = { title: string; privacy: string; sections: readonly (readonly [string, string])[] };

export const launchTerms = {
  en: {
    title: "Terms of use", privacy: "Privacy",
    sections: [
      ["Free public tools","Use the generator, templates and calculators for invoices you are authorized to prepare. No account or subscription is required."],
      ["Customer details","Enter only details you are authorized to process. Download your document before closing the page and choose carefully who receives the file."],
      ["Tax and recordkeeping","Check the tax rate, exemptions, invoice identifiers and required wording for each transaction. Keep your own records and use the required format when structured electronic invoicing applies."],
    ],
  },
  fr: {
    title: "Conditions d’utilisation", privacy: "Confidentialité",
    sections: [
      ["Outils publics gratuits","Utilisez le générateur, les modèles et les calculateurs pour les factures que vous êtes autorisé à établir. Aucun compte ni abonnement n’est requis."],
      ["Données des clients","Saisissez uniquement les données que vous êtes autorisé à traiter. Téléchargez le document avant de fermer la page et choisissez avec soin les destinataires du fichier."],
      ["Fiscalité et conservation","Vérifiez le taux de TVA, les exonérations, les identifiants et les mentions obligatoires pour chaque opération. Conservez vos propres archives et utilisez le format requis si la facturation électronique structurée s’applique."],
    ],
  },
  es: {
    title: "Condiciones de uso", privacy: "Privacidad",
    sections: [
      ["Herramientas públicas gratuitas","Usa el generador, las plantillas y las calculadoras para facturas que tengas autorización para preparar. No necesitas cuenta ni suscripción."],
      ["Datos de clientes","Introduce solo los datos que tengas autorización para tratar. Descarga el documento antes de cerrar la página y elige con cuidado a quién envías el archivo."],
      ["Fiscalidad y conservación","Comprueba el tipo impositivo, las exenciones, los identificadores y las menciones obligatorias de cada operación. Conserva tus propios registros y utiliza el formato exigido cuando corresponda la facturación electrónica estructurada."],
    ],
  },
  ar: {
    title: "شروط الاستخدام", privacy: "الخصوصية",
    sections: [
      ["الأدوات العامة المجانية","استخدم المنشئ والقوالب والحاسبات لإعداد الفواتير التي تملك صلاحية إعدادها. لا يلزم إنشاء حساب أو اشتراك."],
      ["بيانات العملاء","أدخل فقط البيانات التي تملك صلاحية معالجتها. نزّل المستند قبل إغلاق الصفحة واختر بعناية من ترسل إليه الملف."],
      ["الضرائب وحفظ السجلات","تحقّق من معدل الضريبة والإعفاءات والمعرّفات والعبارات المطلوبة لكل معاملة. احتفظ بسجلاتك واستخدم الصيغة المطلوبة عندما تسري متطلبات الفوترة الإلكترونية المهيكلة."],
    ],
  },
  de: {
    title: "Nutzungsbedingungen", privacy: "Datenschutz",
    sections: [
      ["Kostenlose öffentliche Werkzeuge","Nutze den Generator, die Vorlagen und die Rechner für Rechnungen, die du erstellen darfst. Du brauchst weder ein Konto noch ein Abo."],
      ["Kundendaten","Gib nur Daten ein, die du verarbeiten darfst. Lade das Dokument vor dem Schließen der Seite herunter und entscheide sorgfältig, wer die Datei erhält."],
      ["Steuern und Aufbewahrung","Prüfe Steuersatz, Befreiungen, Kennnummern und Pflichtangaben für jeden Umsatz. Bewahre deine Unterlagen selbst auf und nutze das erforderliche Format, wenn strukturierte elektronische Rechnungen vorgeschrieben sind."],
    ],
  },
} as const satisfies Record<PublicLanguage, Terms>;
