import type { PublicLanguage } from "./public-site";

type BrandCopy = {
  description: string;
  audiences: string;
  people: [string, string][];
  languageTitle: string;
  languageText: string;
  workspaceTitle: string;
  workspaceText: string;
  example: string;
  contactDescription: string;
  support: string;
  resources: [string, string, string];
};

export const brandPages = {
  en: {
    description: "FAKTURAS is a free invoicing toolkit for independent businesses. Choose a template, enter the work you delivered and download a PDF for your client.",
    audiences: "Built for the way you work",
    people: [
      ["Freelancers", "Turn a day rate, a fixed fee or a few hours of work into an itemized invoice."],
      ["Agencies", "Outline a project in a quote, then use your own branding on the client’s invoice."],
      ["Small businesses", "Itemize products and services, apply discounts and check VAT before you export."],
    ],
    languageTitle: "Your client’s language, your currency",
    languageText: "Use the site in English, French, Spanish, Arabic or German. Choose the document language separately and set the currency for each invoice.",
    workspaceTitle: "Inside the planned workspace",
    workspaceText: "We’re preparing a private space for client records, invoices, quotes, payment entries and outstanding balances. The public PDF tools are available today without an account.",
    example: "Invoice template",
    contactDescription: "Get help with the invoice generator, templates, PDF exports or your privacy choices.",
    support: "Email support",
    resources: ["Find instructions for creating and exporting documents.", "See how FAKTURAS handles your information.", "Check the latest public website monitoring runs."],
  },
  fr: {
    description: "FAKTURAS propose des outils de facturation gratuits pour les indépendants et les petites entreprises. Choisissez un modèle, détaillez votre prestation et téléchargez le PDF pour votre client.",
    audiences: "À chaque activité sa facture",
    people: [
      ["Indépendants", "Facturez à la journée, à l’heure ou au forfait en détaillant vos prestations."],
      ["Agences", "Présentez votre projet dans un devis, puis personnalisez la facture aux couleurs de votre agence."],
      ["Petites entreprises", "Détaillez vos produits et services, appliquez les remises et vérifiez la TVA avant l’export."],
    ],
    languageTitle: "La langue de votre client, votre devise",
    languageText: "Utilisez le site en anglais, français, espagnol, arabe ou allemand. Choisissez séparément la langue du document et la devise de chaque facture.",
    workspaceTitle: "Le futur espace de travail",
    workspaceText: "Nous préparons un espace privé pour gérer les clients, les factures, les devis, les paiements et les soldes à recevoir. Les outils PDF sont déjà accessibles sans compte.",
    example: "Modèle de facture",
    contactDescription: "Besoin d’aide avec le générateur de factures, les modèles, les exports PDF ou vos choix de confidentialité ?",
    support: "Assistance par e-mail",
    resources: ["Consultez les étapes pour créer et exporter vos documents.", "Découvrez comment FAKTURAS traite vos informations.", "Consultez les derniers contrôles de disponibilité du site."],
  },
  es: {
    description: "FAKTURAS ofrece herramientas gratuitas de facturación para profesionales y pequeñas empresas. Elige una plantilla, detalla el trabajo realizado y descarga un PDF para tu cliente.",
    audiences: "Una factura para cada forma de trabajar",
    people: [
      ["Profesionales independientes", "Desglosa tus servicios por hora, por jornada o por proyecto."],
      ["Agencias", "Presenta el proyecto en un presupuesto y personaliza la factura con la identidad de tu agencia."],
      ["Pequeñas empresas", "Detalla los productos y servicios, aplica descuentos y comprueba el IVA antes de exportar."],
    ],
    languageTitle: "El idioma de tu cliente, tu moneda",
    languageText: "Utiliza el sitio en inglés, francés, español, árabe o alemán. Elige por separado el idioma del documento y la moneda de cada factura.",
    workspaceTitle: "El futuro espacio de trabajo",
    workspaceText: "Estamos preparando un espacio privado para gestionar clientes, facturas, presupuestos, pagos y saldos pendientes. Las herramientas PDF ya están disponibles sin cuenta.",
    example: "Plantilla de factura",
    contactDescription: "Consulta tus dudas sobre el generador de facturas, las plantillas, la exportación a PDF o las opciones de privacidad.",
    support: "Asistencia por correo",
    resources: ["Consulta los pasos para crear y exportar documentos.", "Descubre cómo trata FAKTURAS tu información.", "Revisa las últimas comprobaciones de disponibilidad del sitio."],
  },
  ar: {
    description: "توفّر FAKTURAS أدوات مجانية للفوترة للمستقلين وأصحاب الأعمال الصغيرة. اختر قالبًا، وأضف تفاصيل العمل الذي أنجزته، ثم نزّل الفاتورة بصيغة PDF لعميلك.",
    audiences: "فوترة تناسب طبيعة عملك",
    people: [
      ["المستقلون", "فصّل أتعابك بحسب الساعات أو الأيام أو المبلغ المتفق عليه للمشروع."],
      ["الوكالات", "وضّح نطاق المشروع في عرض سعر، ثم خصّص الفاتورة بهوية وكالتك."],
      ["المنشآت الصغيرة", "أدرج المنتجات والخدمات، وطبّق الخصومات، وراجع ضريبة القيمة المضافة قبل التصدير."],
    ],
    languageTitle: "لغة عميلك وعملة فاتورتك",
    languageText: "استخدم الموقع بالإنجليزية أو الفرنسية أو الإسبانية أو العربية أو الألمانية. يمكنك اختيار لغة المستند بشكل مستقل وتحديد عملة كل فاتورة.",
    workspaceTitle: "مساحة العمل المرتقبة",
    workspaceText: "نعمل على إعداد مساحة خاصة لإدارة سجلات العملاء والفواتير وعروض الأسعار والمدفوعات والأرصدة المستحقة. يمكنك الآن استخدام أدوات PDF العامة دون حساب.",
    example: "قالب فاتورة",
    contactDescription: "احصل على المساعدة بشأن إنشاء الفواتير أو استخدام القوالب أو تصدير ملفات PDF أو إدارة خيارات الخصوصية.",
    support: "الدعم عبر البريد الإلكتروني",
    resources: ["تعرّف على خطوات إنشاء المستندات وتصديرها.", "اطّلع على كيفية تعامل FAKTURAS مع معلوماتك.", "راجع أحدث نتائج مراقبة توافر الموقع."],
  },
  de: {
    description: "FAKTURAS bietet kostenlose Rechnungswerkzeuge für Selbstständige und kleine Unternehmen. Wähle eine Vorlage, erfasse deine Leistungen und lade die Rechnung als PDF für deine Kundschaft herunter.",
    audiences: "Passend zu deinem Arbeitsalltag",
    people: [
      ["Selbstständige", "Rechne deine Leistungen nach Stunden, mit einem Tagessatz oder als Pauschale ab."],
      ["Agenturen", "Beschreibe das Projekt in einem Angebot und gestalte die Rechnung im Design deiner Agentur."],
      ["Kleine Unternehmen", "Erfasse Produkte und Leistungen, verrechne Rabatte und prüfe die Umsatzsteuer vor dem Export."],
    ],
    languageTitle: "Die Sprache deiner Kundschaft, deine Währung",
    languageText: "Nutze die Website auf Englisch, Französisch, Spanisch, Arabisch oder Deutsch. Wähle die Dokumentsprache unabhängig davon und lege die Währung für jede Rechnung fest.",
    workspaceTitle: "Der geplante Arbeitsbereich",
    workspaceText: "Wir bereiten einen privaten Bereich für Kundendaten, Rechnungen, Angebote, Zahlungen und offene Beträge vor. Die öffentlichen PDF-Werkzeuge sind schon heute ohne Konto verfügbar.",
    example: "Rechnungsvorlage",
    contactDescription: "Hier bekommst du Hilfe zum Rechnungsgenerator, zu Vorlagen, zum PDF-Export und zu deinen Datenschutzeinstellungen.",
    support: "Support per E-Mail",
    resources: ["So erstellst und exportierst du deine Dokumente.", "Erfahre, wie FAKTURAS mit deinen Daten umgeht.", "Sieh dir die jüngsten Verfügbarkeitsprüfungen der Website an."],
  },
} satisfies Record<PublicLanguage, BrandCopy>;
