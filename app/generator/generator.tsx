"use client";
import {ThemeControl} from "../theme-control";
import {guide} from "@/lib/i18n/public-guide";
import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { BrandMark } from "@/lib/documents/brand";
import { documentLanguage, documentText, languageNames } from "@/lib/documents/language";
import { Editor } from "@/lib/documents/Editor";
import type { Draft } from "@/lib/documents/model";
import { publicPath } from "@/lib/i18n/public-site";
import "./public-editor.css";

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
  const homeUrl = publicPath(lang, "/");
  const toolsUrl = publicPath(lang, "/tools");
  const languageLinks = Object.entries(languageNames).map(([code, name]) => (
    <Link key={code} lang={code} hrefLang={code} href={languageUrl(code)} scroll={false}
      aria-current={code === lang ? "page" : undefined}>{name}</Link>
  ));
  return (
    <main className="doc-shell doc-public" lang={lang} dir={dir}>
      <header className="editor-mast">
        <Link href={homeUrl} className="doc-brand"><BrandMark /> FAKTURAS</Link>
        <nav className="editor-desktop-nav" aria-label={t("Language")}>
          <Link href={toolsUrl}>{toolsLabel}</Link>
          {languageLinks}
        </nav>
        <ThemeControl label={guide[lang].light}/>
        <details key={lang} className="editor-menu">
          <summary aria-label={{en:"Menu",fr:"Menu",es:"Menú",ar:"القائمة",de:"Menü"}[lang]}>
            <span aria-hidden="true" className="editor-menu-icon"/>
          </summary>
          <nav aria-label={t("Language")}><Link href={toolsUrl}>{toolsLabel}</Link>{languageLinks}</nav>
        </details>
      </header>
      <Editor language={lang} initial={initial} showPageHeading />
    </main>
  );
}
