import { workspaceLanguage } from "./navigation";

export const languageNames = {
  en: "English", fr: "Français", es: "Español", ar: "العربية", de: "Deutsch",
} as const;
export type EntryLocale = keyof typeof languageNames;
const position = { en: 0, fr: 1, es: 2, ar: 3, de: 4 } as const;

const copy = {
  workspace: ["Your workspace", "Votre espace de travail", "Tu espacio de trabajo", "مساحة عملك", "Ihr Arbeitsbereich"],
  inbox: ["Check your inbox", "Consultez votre boîte de réception", "Revisa tu bandeja de entrada", "تحقّق من بريدك الوارد", "Prüfen Sie Ihren Posteingang"],
  intro: ["Sign in or create an account with your email address.", "Connectez-vous ou créez un compte avec votre adresse e-mail.", "Inicia sesión o crea una cuenta con tu correo electrónico.", "سجّل الدخول أو أنشئ حسابًا باستخدام بريدك الإلكتروني.", "Melden Sie sich mit Ihrer E-Mail-Adresse an oder erstellen Sie ein Konto."],
  verify: ["Open the sign-in link in the same browser, or enter the code sent to", "Ouvrez le lien dans le même navigateur ou saisissez le code envoyé à", "Abre el enlace en el mismo navegador o introduce el código enviado a", "افتح رابط الدخول في المتصفح نفسه أو أدخل الرمز المرسل إلى", "Öffnen Sie den Link im selben Browser oder geben Sie den Code ein, den wir an folgende Adresse geschickt haben:"],
  offline: ["Sign-in is currently unavailable.", "La connexion est actuellement indisponible.", "El inicio de sesión no está disponible.", "تسجيل الدخول غير متاح حاليًا.", "Die Anmeldung ist derzeit nicht verfügbar."],
  token: ["One-time code", "Code à usage unique", "Código de un solo uso", "رمز لمرة واحدة", "Einmalcode"],
  address: ["Email address", "Adresse e-mail", "Correo electrónico", "البريد الإلكتروني", "E-Mail-Adresse"],
  signIn: ["Sign in", "Se connecter", "Iniciar sesión", "تسجيل الدخول", "Anmelden"],
  send: ["Send sign-in email", "Envoyer le lien de connexion", "Enviar correo de acceso", "إرسال رسالة الدخول", "Anmelde-E-Mail senden"],
  resend: ["Request a new email", "Demander un nouvel e-mail", "Solicitar otro correo", "طلب رسالة جديدة", "Neue E-Mail anfordern"],
  home: ["Back to homepage", "Retour à l’accueil", "Volver al inicio", "العودة للرئيسية", "Zur Startseite"],
  emailError: ["Enter a valid email address.", "Saisissez une adresse e-mail valide.", "Introduce un correo válido.", "أدخل بريدًا إلكترونيًا صالحًا.", "Geben Sie eine gültige E-Mail-Adresse ein."],
  linkError: ["Request a fresh link and open it in the same browser.", "Demandez un nouveau lien et ouvrez-le dans le même navigateur.", "Solicita un enlace nuevo y ábrelo en el mismo navegador.", "اطلب رابطًا جديدًا وافتحه في المتصفح نفسه.", "Fordern Sie einen neuen Link an und öffnen Sie ihn im selben Browser."],
  sendError: ["Check the address and try again shortly.", "Vérifiez l’adresse et réessayez dans un instant.", "Comprueba la dirección y vuelve a intentarlo en un momento.", "تحقّق من العنوان وحاول بعد قليل.", "Prüfen Sie die Adresse und versuchen Sie es gleich noch einmal."],
  codeError: ["Check your code or request a new one.", "Vérifiez le code ou demandez-en un nouveau.", "Comprueba el código o solicita otro.", "تحقّق من الرمز أو اطلب رمزًا جديدًا.", "Prüfen Sie den Code oder fordern Sie einen neuen an."],
  createTitle: ["Create your workspace", "Créez votre espace de travail", "Crea tu espacio de trabajo", "أنشئ مساحة عملك", "Erstellen Sie Ihren Arbeitsbereich"],
  createIntro: ["Enter the business name you want to appear on invoices.", "Indiquez le nom de votre entreprise tel qu’il figurera sur les factures.", "Introduce el nombre de la empresa que aparecerá en las facturas.", "أدخل اسم النشاط التجاري كما سيظهر في الفواتير.", "Geben Sie den Firmennamen ein, der auf Ihren Rechnungen stehen soll."],
  business: ["Business name", "Nom de l’entreprise", "Nombre de la empresa", "اسم النشاط التجاري", "Firmenname"],
  language: ["Language", "Langue", "Idioma", "اللغة", "Sprache"],
  create: ["Create workspace", "Créer l’espace de travail", "Crear espacio de trabajo", "إنشاء مساحة العمل", "Arbeitsbereich erstellen"],
  signOut: ["Sign out", "Se déconnecter", "Cerrar sesión", "تسجيل الخروج", "Abmelden"],
  retry: ["Check your entries and try again.", "Vérifiez les informations et réessayez.", "Comprueba los datos y vuelve a intentarlo.", "تحقّق من البيانات وحاول مجددًا.", "Prüfen Sie Ihre Angaben und versuchen Sie es erneut."],
  erase: ["Delete my account", "Supprimer mon compte", "Eliminar mi cuenta", "حذف حسابي", "Mein Konto löschen"],
  eraseIntro: ["First delete any workspaces you own and sign in again if your last sign-in was over 15 minutes ago. Deletion removes your account and memberships.", "Supprimez d’abord les espaces dont vous êtes propriétaire. Reconnectez-vous si votre connexion date de plus de 15 minutes. Votre compte et vos adhésions seront supprimés.", "Elimina primero los espacios de tu propiedad. Si han pasado más de 15 minutos, vuelve a iniciar sesión. Se eliminarán tu cuenta y tus membresías.", "احذف مساحات العمل التي تملكها أولًا، وسجّل الدخول مجددًا إذا مضى أكثر من ١٥ دقيقة. سيُحذف حسابك وعضوياتك.", "Löschen Sie zuerst alle eigenen Arbeitsbereiche. Melden Sie sich erneut an, wenn Ihre letzte Anmeldung über 15 Minuten zurückliegt. Ihr Konto und Ihre Mitgliedschaften werden gelöscht."],
  confirmEmail: ["Confirm your account email", "Confirmez l’adresse e-mail de votre compte", "Confirma el correo de tu cuenta", "أكّد بريد حسابك الإلكتروني", "E-Mail-Adresse des Kontos bestätigen"],
  confirmErase: ["Permanently erase my account", "Supprimer définitivement mon compte", "Eliminar mi cuenta de forma permanente", "حذف حسابي نهائيًا", "Mein Konto endgültig löschen"],
} satisfies Record<string, [string, string, string, string, string]>;

export function entryText(locale: EntryLocale) {
  return (key: keyof typeof copy) => copy[key][position[locale]];
}

export function entryLocale(value: unknown) {
  return workspaceLanguage(typeof value === "string" ? value : "");
}
