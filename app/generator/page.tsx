import Link from "next/link";
import {BrandMark} from "@/lib/documents/brand";
import { documentLanguage, documentText, languageNames } from "@/lib/documents/language";
import { Editor } from "@/lib/documents/Editor";
import { emptyDraft } from "@/lib/documents/model";
import { templateFor } from "@/lib/documents/templates";
import "@/lib/documents/document.css";
export const metadata = {
  title: "Free invoice generator",
  description:
    "Create a professional invoice with VAT, discounts, a live preview and a downloadable PDF.",
  alternates: { canonical: "/generator" },
};
export const dynamic = "force-dynamic";
export default async function Generator({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; lang?: string }>;
}) {
  const query = await searchParams;
  const lang = documentLanguage(query.lang);
  const t = documentText(lang);
  const template = templateFor(query.template || "signature");
  return (
    <main className="doc-shell doc-public" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <nav>
        <Link href={lang === "en" ? "/" : "/" + lang} className="doc-brand"><BrandMark/> FAKTURAS</Link>
        <Link href={lang === "en" ? "/login" : "/login?lang=" + lang}>{t("Sign in")}</Link>
      </nav>
      <h1>{t("Invoice generator")}</h1>
      <p>
        {t("Customize your invoice, check the preview and download a PDF.")}
      </p>
      <nav className="doc-languages" aria-label={t("Language")}>
        {Object.entries(languageNames).map(([code, name]) => <Link key={code} lang={code} href={{pathname:"/generator",query:{lang:code, template:template.id}}} aria-current={code === lang ? "page" : undefined}>{name}</Link>)}
      </nav>
      <Editor key={lang + template.id} language={lang} initial={{ ...emptyDraft(), language:lang, template: template.id, accent: template.accent }} />
    </main>
  );
}
