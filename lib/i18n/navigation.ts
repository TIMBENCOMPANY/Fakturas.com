export const navigation = {
  en: [
    "Overview",
    "Documents",
    "Clients",
    "Products & services",
    "Settings",
    "Administration",
    "PDF archive",
    "Sign out",
  ],
  fr: [
    "Vue d’ensemble",
    "Documents",
    "Clients",
    "Produits et services",
    "Paramètres",
    "Administration",
    "Archives PDF",
    "Déconnexion",
  ],
  es: [
    "Resumen",
    "Documentos",
    "Clientes",
    "Productos y servicios",
    "Configuración",
    "Administración",
    "Archivo PDF",
    "Cerrar sesión",
  ],
  ar: [
    "نظرة عامة",
    "المستندات",
    "العملاء",
    "المنتجات والخدمات",
    "الإعدادات",
    "الإدارة",
    "أرشيف PDF",
    "تسجيل الخروج",
  ],
  de: [
    "Übersicht",
    "Dokumente",
    "Kunden",
    "Produkte und Leistungen",
    "Einstellungen",
    "Verwaltung",
    "PDF-Archiv",
    "Abmelden",
  ],
} as const;

export function workspaceLanguage(value: string) {
  return Object.hasOwn(navigation, value)
    ? (value as keyof typeof navigation)
    : "en";
}
