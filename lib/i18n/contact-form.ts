import type { PublicLanguage } from "./public-site";

type ContactFormCopy = {
  intro: string; formHeading: string; notice: string; send: string;
  name: string; email: string; subject: string; message: string;
  required: string; invalidEmail: string; direct: string;
};

export const contactFormCopy = {
  en: {
    intro: "Questions about FAKTURAS? Get in touch with our team.",
    formHeading: "Send a message", notice: "Form delivery is currently unavailable. Email us directly for a reply. Entries here are neither sent nor saved.",
    name: "Full name", email: "Email", subject: "Subject", message: "Message", send: "Send message",
    required: "Please complete this field.", invalidEmail: "Enter a valid email address.", direct: "Email our team",
  },
  fr: {
    intro: "Une question sur FAKTURAS ? Écrivez à notre équipe.",
    formHeading: "Envoyer un message", notice: "L’envoi par formulaire est indisponible. Pour obtenir une réponse, écrivez-nous par e-mail. Les informations saisies ici ne sont ni envoyées ni enregistrées.",
    name: "Nom complet", email: "Adresse e-mail", subject: "Objet", message: "Message", send: "Envoyer le message",
    required: "Veuillez remplir ce champ.", invalidEmail: "Saisissez une adresse e-mail valide.", direct: "Écrivez à notre équipe",
  },
  es: {
    intro: "¿Tienes preguntas sobre FAKTURAS? Escribe a nuestro equipo.",
    formHeading: "Enviar un mensaje", notice: "El envío por formulario aún no está disponible. Escríbenos por correo para recibir una respuesta. Los datos que introduzcas aquí no se envían ni se guardan.",
    name: "Nombre completo", email: "Correo electrónico", subject: "Asunto", message: "Mensaje", send: "Enviar mensaje",
    required: "Completa este campo.", invalidEmail: "Introduce una dirección de correo válida.", direct: "Correo de contacto",
  },
  ar: {
    intro: "هل لديك سؤال عن FAKTURAS؟ يسعد فريقنا بمساعدتك.",
    formHeading: "إرسال رسالة", notice: "الإرسال عبر النموذج غير متاح حاليًا. للحصول على رد، راسلنا مباشرةً عبر البريد الإلكتروني. لا تُرسل البيانات التي تدخلها هنا ولا تُحفظ.",
    name: "الاسم الكامل", email: "البريد الإلكتروني", subject: "الموضوع", message: "الرسالة", send: "إرسال الرسالة",
    required: "يرجى إكمال هذا الحقل.", invalidEmail: "أدخل عنوان بريد إلكتروني صالحًا.", direct: "راسل فريقنا",
  },
  de: {
    intro: "Du hast eine Frage zu FAKTURAS? Schreib unserem Team.",
    formHeading: "Nachricht senden", notice: "Der Formularversand ist derzeit deaktiviert. Schreib uns direkt per E-Mail, um eine Antwort zu erhalten. Deine Eingaben hier werden weder versendet noch gespeichert.",
    name: "Vollständiger Name", email: "E-Mail-Adresse", subject: "Betreff", message: "Nachricht", send: "Nachricht senden",
    required: "Bitte fülle dieses Feld aus.", invalidEmail: "Gib eine gültige E-Mail-Adresse ein.", direct: "E-Mail an unser Team",
  },
} satisfies Record<PublicLanguage, ContactFormCopy>;
