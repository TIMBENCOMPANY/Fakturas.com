import {guidePaths} from "./public-guide";
import { templates } from "@/lib/documents/templates";
import { toolSlugs } from "./invoice-tools";

export const languages = { en: "English", fr: "Français", es: "Español", ar: "العربية", de: "Deutsch" } as const;
export type PublicLanguage = keyof typeof languages;
export const publicLanguages = Object.keys(languages) as PublicLanguage[];
export const publicPaths = ["/", ...guidePaths, "/pricing", "/privacy", "/terms", "/templates", ...templates.map(t => "/templates/" + t.id), "/tools", ...toolSlugs.map(slug => "/tools/" + slug)];
export function publicPath(lang: PublicLanguage, path: string) {
  if (lang === "en") return path;
  return "/" + lang + (path === "/" ? "" : path);
}
export function productPath(lang: PublicLanguage, path: string) {
  if (lang === "en") return path;
  return path + (path.includes("?") ? "&" : "?") + "lang=" + lang;
}
export function publicAlternates(lang: PublicLanguage, path: string) {
  const absolute = (language: PublicLanguage) => "https://fakturas.com" + publicPath(language, path);
  return {canonical: absolute(lang), languages: {...Object.fromEntries(publicLanguages.map(l => [l, absolute(l)])), "x-default": absolute("en")}};
}
