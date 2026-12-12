import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import type { CSSProperties } from "react";
import { templates } from "@/lib/documents/templates";
import { publicPath, productPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { guide } from "@/lib/i18n/public-guide";
import { copy } from "./copy";
import { productCopy } from "./product-copy";
import { PreviewDialog } from "./preview-dialog";
import { SampleImage } from "./template-sample";
import { TemplateRail } from "./template-rail";

export { templates };
type Template = (typeof templates)[number];

const captions = {
  en: { count: "14 templates", mode: "Print mode", close: "Close preview", zoom: "Zoom in", fit: "Fit page", paper: "Page format" },
  fr: { count: "14 modèles", mode: "Mode d’impression", close: "Fermer l’aperçu", zoom: "Agrandir", fit: "Afficher la page entière", paper: "Format de page" },
  es: { count: "14 plantillas", mode: "Modo de impresión", close: "Cerrar vista previa", zoom: "Ampliar", fit: "Ajustar página", paper: "Formato de página" },
  ar: { count: "١٤ قالبًا", mode: "وضع الطباعة", close: "إغلاق المعاينة", zoom: "تكبير", fit: "عرض الصفحة كاملة", paper: "حجم الصفحة" },
  de: { count: "14 Vorlagen", mode: "Druckmodus", close: "Vorschau schließen", zoom: "Vergrößern", fit: "Ganze Seite anzeigen", paper: "Seitenformat" },
};

export function TemplateCard({ template, lang, eager = false, sectionHeading = false }: {
  template: Template; lang: PublicLanguage; eager?: boolean; sectionHeading?: boolean;
}) {
  const Heading = sectionHeading ? "h2" : "h3";
  const index = templates.findIndex(t => t.id === template.id);
  return <article className="mk-card plate-card"
    style={{ "--plate-ink": template.accent } as CSSProperties}>
    <div className="mk-mat plate-mat">
      <SampleImage id={template.id} mode={template.family ? "dark" : "light"} lang={lang} alt="" eager={eager}/>
    </div>
    <div className="plate-caption">
      <div><Heading><Link prefetch={false} href={publicPath(lang,`/templates/${template.id}`)}>
        {template.name}</Link></Heading><p>{copy[lang].details[index]}</p></div>
      <ArrowUpRight size={18} aria-hidden="true"/>
    </div>
  </article>;
}

export function TemplateGallery({ lang }: { lang: PublicLanguage }) {
  const c = copy[lang];
  return <section className="mk-wrap plate-library section-page">
    <header className="section-heading"><h1 id="library-title">{c.library[3]}</h1><p>{c.library[4]}</p></header>
    <TemplateRail lang={lang} count={captions[lang].count}>
      {templates.map((t,i) =>
        <TemplateCard lang={lang} template={t} key={t.id} eager={i===0} sectionHeading/>)}
    </TemplateRail>
  </section>;
}

export function TemplateDetail({ lang, template, description }: {
  lang: PublicLanguage; template: Template; description: string;
}) {
  const c = copy[lang];
  return <>
    <Link className="plate-back" prefetch={false} href={publicPath(lang,"/templates")}>
      <ArrowLeft size={17} aria-hidden="true"/>{c.library[5]}
    </Link>
    <PreviewDialog lang={lang} id={template.id} title={template.name} initialMode={template.family ? "dark" : "light"}
      description={description} accent={template.accent}
      modes={productCopy[lang].modes}
      labels={{ ...captions[lang], preview: guide[lang].preview, select: c.library[6] }}
      generatorHref={productPath(lang,`/generator?template=${template.id}`)}/>
  </>;
}
