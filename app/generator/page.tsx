import type { Metadata } from "next";
import { documentLanguage, documentText, languageNames } from "@/lib/documents/language";
import { emptyDraft } from "@/lib/documents/model";
import { templateFor } from "@/lib/documents/templates";
import { Generator } from "./generator";
import { productPath } from "@/lib/i18n/public-site";
import { toolLabels } from "@/lib/i18n/invoice-tools";
import "@/lib/documents/document.css";

type Props = { searchParams: Promise<{ template?: string; lang?: string; doc?: string; mode?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = documentLanguage((await searchParams).lang);
  const t = documentText(lang);
  const href = (code: string) => code === "en" ? "/generator" : "/generator?lang=" + code;
  return {
    title: t("Invoice generator"),
    description: t("Customize your invoice, check the preview and download a PDF."),
    alternates: {
      canonical: href(lang),
      languages: { "x-default": href("en"), ...Object.fromEntries(Object.keys(languageNames).map(code => [code, href(code)])) },
    },
  };
}

export default async function GeneratorPage({ searchParams }: Props) {
  const query = await searchParams;
  const language = documentLanguage(query.lang);
  const template = templateFor(query.template ?? "signature");
  const kind = query.doc === "quote" ? "quote" : "invoice";
  const documentType = query.doc === "receipt" || query.doc === "proforma" || query.doc === "credit-note" ? query.doc : undefined;
  const mode = query.mode === "light" || query.mode === "dark" || query.mode === "eco"
    ? query.mode
    : template.id === "signature" && kind === "invoice" && !documentType ? "dark" : "light";
  const url = "https://fakturas.com" + productPath(language, "/generator");
  const schema = {
    "@context": "https://schema.org", "@type": "WebApplication", url, inLanguage: language,
    name: documentText(language)("Invoice generator"), isAccessibleForFree: true,
    applicationCategory: "BusinessApplication", operatingSystem: "Web",
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(schema).replace(/</g, "\\u003c")}} />
    <Generator key={[template.id,kind,documentType,mode].join("/")} toolsLabel={toolLabels[language].hub} initial={{ ...emptyDraft(), kind, documentType, language, mode, template: template.id, accent: template.accent }} />
  </>;
}
