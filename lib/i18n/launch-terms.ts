import type { PublicLanguage } from "./public-site";

type Terms = { title: string; privacy: string; sections: readonly (readonly [string, string])[] };

export const launchTerms = {
  en: {
    title: "Terms of use", privacy: "Privacy",
    sections: [
      ["Free business use", "Use FAKTURAS to prepare invoices and quotes for a business you are authorized to represent. The Free plan has a monthly issuance limit. Creating a workspace does not start a paid subscription."],
      ["Workspace access", "Protect your sign-in email and codes. Only enter client data you have authority to use. Share invoice links with intended recipients and revoke links when access is no longer needed."],
      ["Taxes and recordkeeping", "Choose the tax country and default VAT rate in your business settings. Check the rate, exemptions, identifiers and required wording for each transaction before issuing an invoice. Download copies for your records. If your customer requires a structured electronic invoice, arrange delivery in the required format."],
    ],
  },
  fr: {
    title: "Conditions d’utilisation", privacy: "Confidentialité",
    sections: [
      ["Usage professionnel gratuit", "Utilisez FAKTURAS pour établir des factures et des devis au nom d’une entreprise que vous êtes autorisé à représenter. L’offre Free prévoit un plafond mensuel d’émission. La création d’un espace ne déclenche aucun abonnement payant."],
      ["Accès à l’espace", "Protégez votre messagerie et vos codes de connexion. Saisissez uniquement les données clients que vous êtes autorisé à utiliser. Partagez les liens de facturation avec les destinataires prévus et révoquez-les lorsque l’accès devient inutile."],
      ["Taxes et conservation", "Indiquez le pays d’imposition et le taux de TVA par défaut dans les paramètres de l’entreprise. Avant chaque émission, vérifiez le taux, les exonérations, les identifiants et les mentions obligatoires de l’opération. Téléchargez vos exemplaires pour les conserver. Si votre client exige une facture électronique structurée, transmettez-la dans le format requis."],
    ],
  },
  es: {
    title: "Condiciones de uso", privacy: "Privacidad",
    sections: [
      ["Uso profesional gratuito", "Utiliza FAKTURAS para preparar facturas y presupuestos en nombre de una empresa a la que tengas autorización para representar. El plan Free tiene un límite mensual de emisión. Crear un espacio de trabajo no inicia una suscripción de pago."],
      ["Acceso al espacio de trabajo", "Protege tu cuenta de correo y tus códigos de acceso. Introduce únicamente datos de clientes que tengas autorización para utilizar. Comparte los enlaces de las facturas con sus destinatarios y revócalos cuando ya no necesiten acceder."],
      ["Impuestos y conservación", "Selecciona el país de tributación y el tipo de IVA predeterminado en los ajustes de la empresa. Antes de emitir una factura, comprueba el tipo, las exenciones, los identificadores y las menciones obligatorias de la operación. Descarga copias para tu archivo. Si el cliente exige una factura electrónica estructurada, envíala en el formato requerido."],
    ],
  },
  ar: {
    title: "شروط الاستخدام", privacy: "الخصوصية",
    sections: [
      ["الاستخدام المهني المجاني", "استخدم FAKTURAS لإعداد الفواتير وعروض الأسعار لمنشأة تملك صلاحية تمثيلها. تتيح خطة Free إصدار عدد محدد من المستندات شهريًا. لا يؤدي إنشاء مساحة عمل إلى بدء اشتراك مدفوع."],
      ["الوصول إلى مساحة العمل", "احمِ بريدك الإلكتروني ورموز تسجيل الدخول. أدخل فقط بيانات العملاء التي تملك صلاحية استخدامها. شارك روابط الفواتير مع المستلمين المعنيين وألغِ الروابط عند انتهاء الحاجة إليها."],
      ["الضرائب وحفظ السجلات", "اختر بلد الضريبة ومعدل ضريبة القيمة المضافة الافتراضي في إعدادات المنشأة. قبل إصدار كل فاتورة، تحقّق من المعدل والإعفاءات والمعرّفات والعبارات الإلزامية التي تنطبق على المعاملة. نزّل نسخًا لسجلاتك. إذا طلب العميل فاتورة إلكترونية مهيكلة، فأرسلها بالتنسيق المطلوب."],
    ],
  },
  de: {
    title: "Nutzungsbedingungen", privacy: "Datenschutz",
    sections: [
      ["Kostenlose geschäftliche Nutzung", "Mit FAKTURAS kannst du Rechnungen und Angebote für ein Unternehmen erstellen, das du vertreten darfst. Im Tarif Free gilt ein monatliches Dokumentenlimit. Mit der Einrichtung eines Arbeitsbereichs schließt du kein kostenpflichtiges Abo ab."],
      ["Zugang zum Arbeitsbereich", "Schütze dein E-Mail-Konto und deine Anmeldecodes. Gib nur Kundendaten ein, die du verwenden darfst. Teile Rechnungslinks mit den vorgesehenen Empfängern und widerrufe die Freigabe, wenn sie keinen Zugriff mehr benötigen."],
      ["Steuern und Aufbewahrung", "Wähle das Steuerland und den voreingestellten Umsatzsteuersatz in den Unternehmenseinstellungen. Prüfe vor jeder Rechnungsstellung den Steuersatz, mögliche Befreiungen, Kennnummern und Pflichtangaben für den jeweiligen Umsatz. Lade Kopien für deine Unterlagen herunter. Verlangt dein Kunde eine strukturierte elektronische Rechnung, übermittle sie im geforderten Format."],
    ],
  },
} as const satisfies Record<PublicLanguage, Terms>;
