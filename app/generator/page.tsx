import type { Metadata } from "next";
import { documentLanguage, documentText, languageNames } from "@/lib/documents/language";
import { emptyDraft } from "@/lib/documents/model";
import { templateFor } from "@/lib/documents/templates";
import { Generator } from "./generator";
import "@/lib/documents/document.css";

type Props = { searchParams: Promise<{ template?: string; lang?: string }> };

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
  return <Generator key={template.id} initial={{ ...emptyDraft(), language, template: template.id, accent: template.accent }} />;
}
