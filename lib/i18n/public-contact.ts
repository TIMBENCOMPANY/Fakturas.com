import type { PublicLanguage } from "./public-site";

export const contactEmail = "contact@fakturas.com";

export const officialProfiles = [
  { name: "Facebook", url: "https://www.facebook.com/profile.php?id=61596918852792" },
  { name: "Instagram", url: "https://www.instagram.com/fakturasofficial/" },
  { name: "LinkedIn", url: "https://www.linkedin.com/company/fakturasofficial/" },
  { name: "Pinterest", url: "https://www.pinterest.com/FakturasOfficial/" },
] as const;

export const contactCopy = {
  en: {
    social: "Social profiles",
    contact: "For help with FAKTURAS, email our team. Please leave out invoices, client details and payment information.",
    privacy: "Email us with privacy questions or requests about your personal data. We use your email address and message to respond. Please leave out invoice contents and payment details.",
    terms: "Email us with questions about these terms.",
  },
  fr: {
    social: "Réseaux sociaux",
    contact: "Pour obtenir de l’aide sur FAKTURAS, écrivez à notre équipe. Évitez de joindre des factures ou de communiquer des données de clients ou de paiement.",
    privacy: "Pour toute question sur la confidentialité ou demande concernant vos données personnelles, écrivez-nous. Nous utilisons votre adresse e-mail et votre message pour vous répondre. Évitez d’inclure le contenu de vos factures ou vos données de paiement.",
    terms: "Écrivez-nous pour toute question sur ces conditions.",
  },
  es: {
    social: "Redes sociales",
    contact: "Si necesitas ayuda con FAKTURAS, escribe a nuestro equipo. Evita enviar facturas, datos de clientes o información de pago.",
    privacy: "Escríbenos si tienes preguntas sobre privacidad o solicitudes relacionadas con tus datos personales. Usamos tu dirección de correo y tu mensaje para responderte. Evita incluir el contenido de tus facturas o datos de pago.",
    terms: "Escríbenos si tienes preguntas sobre estas condiciones.",
  },
  ar: {
    social: "حسابات التواصل الاجتماعي",
    contact: "للحصول على مساعدة بشأن FAKTURAS، راسل فريقنا عبر البريد الإلكتروني. يُرجى تجنّب إرسال الفواتير أو بيانات العملاء أو معلومات الدفع.",
    privacy: "راسلنا إذا كان لديك سؤال عن الخصوصية أو طلب يتعلق ببياناتك الشخصية. نستخدم عنوان بريدك الإلكتروني ومحتوى رسالتك للرد عليك. يُرجى تجنّب تضمين محتوى الفواتير أو بيانات الدفع.",
    terms: "راسلنا إذا كانت لديك أسئلة حول شروط الاستخدام.",
  },
  de: {
    social: "Soziale Netzwerke",
    contact: "Wenn du Hilfe mit FAKTURAS brauchst, schreib unserem Team. Bitte sende keine Rechnungen, Kundendaten oder Zahlungsinformationen.",
    privacy: "Schreib uns bei Fragen zum Datenschutz oder bei Anliegen zu deinen personenbezogenen Daten. Wir verwenden deine E-Mail-Adresse und deine Nachricht, um dir zu antworten. Bitte sende keine Rechnungsinhalte oder Zahlungsdaten.",
    terms: "Schreib uns, wenn du Fragen zu diesen Nutzungsbedingungen hast.",
  },
} as const satisfies Record<PublicLanguage, Record<"social" | "contact" | "privacy" | "terms", string>>;
