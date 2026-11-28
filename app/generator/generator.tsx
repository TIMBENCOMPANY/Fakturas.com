"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { BrandMark } from "@/lib/documents/brand";
import { documentLanguage, documentText, languageNames } from "@/lib/documents/language";
import { Editor } from "@/lib/documents/Editor";
import type { Draft } from "@/lib/documents/model";

export function Generator({ initial }: { initial: Draft }) {
  const query = useSearchParams();
  const lang = documentLanguage(query.get("lang"));
  const dir = lang === "ar" ? "rtl" : "ltr";
  const t = documentText(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = documentText(lang)("Invoice generator") + " | FAKTURAS";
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
        <Link href={lang === "en" ? "/login" : "/login?lang=" + lang}>{t("Sign in")}</Link>
      </nav>
      <h1>{t("Invoice generator")}</h1>
      <p>{t("Customize your invoice, check the preview and download a PDF.")}</p>
      <nav className="doc-languages" aria-label={t("Language")}>
        {Object.entries(languageNames).map(([code, name]) => (
          <a key={code} lang={code} href={languageUrl(code)} aria-current={code === lang ? "page" : undefined}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              if (code !== lang) window.history.pushState(null, "", languageUrl(code));
            }}>{name}</a>
        ))}
      </nav>
      <Editor language={lang} initial={initial} />
    </main>
  );
}
