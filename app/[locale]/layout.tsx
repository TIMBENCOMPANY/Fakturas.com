import DocumentShell, {siteMetadata} from "../document-shell";
import { notFound } from "next/navigation";
import {languages} from "@/lib/i18n/public-site";
export const metadata = siteMetadata;
export default async function LocaleLayout({children, params}: {children: React.ReactNode, params:Promise<{locale:string}>}) {
  const {locale} = await params;
  if (locale === "en" || !Object.hasOwn(languages,locale)) notFound();
  return <DocumentShell publicTools locale={locale}>{children}</DocumentShell>;
}
