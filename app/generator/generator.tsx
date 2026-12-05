"use client";
import {guide} from "@/lib/i18n/public-guide";
import {Globe} from "@phosphor-icons/react/dist/ssr/Globe";
import {CaretDown} from "@phosphor-icons/react/dist/ssr/CaretDown";
import {NavDisclosure} from "../nav-disclosure";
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
        <Link href={toolsUrl} className="editor-tools-link">{toolsLabel}</Link>
        <NavDisclosure key={lang} className="editor-language" label={lang.toUpperCase()+" · "+t("Language")+" · "+languageNames[lang]}
          trigger={<><Globe size={19}/>{lang.toUpperCase()}<CaretDown size={11}/></>}>
          <nav aria-label={t("Language")}>{languageLinks}</nav>
        </NavDisclosure>
        <NavDisclosure className="editor-menu" label={{en:"Menu",fr:"Menu",es:"Menú",ar:"القائمة",de:"Menü"}[lang]}
          trigger={<span aria-hidden="true" className="editor-menu-icon"/>}>
          <nav aria-label={{en:"Navigation",fr:"Navigation",es:"Navegación",ar:"التنقل",de:"Navigation"}[lang]}>
            <Link href={toolsUrl}>{toolsLabel}</Link>
            <Link href={publicPath(lang,"/templates")}>{guide[lang].templates}</Link>
            <Link href={publicPath(lang,"/help")}>{guide[lang].help}</Link>
            <Link href={publicPath(lang,"/contact")}>{guide[lang].contact}</Link>
          </nav>
        </NavDisclosure>
      </header>
      <Editor language={lang} initial={initial} showPageHeading />
    </main>
  );
}
