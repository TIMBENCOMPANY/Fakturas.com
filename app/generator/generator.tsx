"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { BrandMark } from "@/lib/documents/brand";
import { documentLanguage, documentText, languageNames } from "@/lib/documents/language";
import { Editor } from "@/lib/documents/Editor";
import type { Draft } from "@/lib/documents/model";
import { publicPath } from "@/lib/i18n/public-site";

export function Generator({ initial, toolsLabel }: { initial: Draft; toolsLabel: string }) {
  const query = useSearchParams();
  const lang = documentLanguage(query.get("lang"));
  const dir = lang === "ar" ? "rtl" : "ltr";
  const t = documentText(lang);
  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", dir);
  }, [lang, dir]);
  function languageUrl(code: string) {
    const params = new URLSearchParams(query);
    if (code === "en") params.delete("lang");
    else params.set("lang", code);
    return params.size ? "/generator?" + params : "/generator";
  }
  return (
    <main className="doc-shell doc-public" lang={lang} dir={dir}>
      <nav>
        <Link href={lang === "en" ? "/" : "/" + lang} className="doc-brand"><BrandMark /> FAKTURAS</Link>
        <Link href={publicPath(lang,"/tools")}>{toolsLabel}</Link>
      </nav>
      <h1>{t("Invoice generator")}</h1>
      <p>{t("Customize your invoice, check the preview and download a PDF.")}</p>
      <nav className="doc-languages" aria-label={t("Language")}>
        {Object.entries(languageNames).map(([code, name]) => (
          <Link key={code} lang={code} href={languageUrl(code)} scroll={false}
            aria-current={code === lang ? "page" : undefined}>{name}</Link>
        ))}
      </nav>
      <Editor language={lang} initial={initial} />
    </main>
  );
}
