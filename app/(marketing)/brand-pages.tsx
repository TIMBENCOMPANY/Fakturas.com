import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { EnvelopeSimple } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple";
import { Globe } from "@phosphor-icons/react/dist/ssr/Globe";
import { SquaresFour } from "@phosphor-icons/react/dist/ssr/SquaresFour";
import { brandPages } from "@/lib/i18n/brand-pages";
import { contactCopy, contactEmail } from "@/lib/i18n/public-contact";
import { guide } from "@/lib/i18n/public-guide";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { copy } from "./copy";
import { SocialLinks } from "./social-links";
import { Sheet, templates } from "./template-library";
import "./brand-pages.css";

export function AboutPage({ lang }: { lang: PublicLanguage }) {
  const g = guide[lang];
  const t = brandPages[lang];
  const c = copy[lang];
  const template = templates[0];
  return <article className="mk-wrap brand-page">
    <header className="brand-story">
      <div className="brand-intro">
        <h1>{g.about}</h1>
        <p>{t.description}</p>
        <Link className="mk-btn" prefetch={false} href={productPath(lang, "/generator")}>{c.hero[3]} <ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <Link prefetch={false} className="brand-proof" href={publicPath(lang, "/templates/" + template.id)}>
        <div className="brand-proof-sheet"><Sheet lang={lang} template={template}/></div>
        <span>{t.example} · <bdi>{template.name}</bdi><ArrowUpRight size={17} aria-hidden="true"/></span>
      </Link>
    </header>
    <section className="brand-audience"><h2>{t.audiences}</h2>
      <div className="brand-audience-list">{t.people.map(([role, description]) =>
        <div key={role}><h3>{role}</h3><p>{description}</p></div>)}</div>
    </section>
    <div className="brand-detail-grid">
      <section><Globe size={26} aria-hidden="true"/><h2>{t.languageTitle}</h2><p>{t.languageText}</p></section>
      <section><SquaresFour size={26} aria-hidden="true"/><h2>{t.workspaceTitle}</h2><p>{t.workspaceText}</p></section>
    </div>
  </article>;
}

export function ContactPage({ lang }: { lang: PublicLanguage }) {
  const g = guide[lang];
  const t = brandPages[lang];
  const c = copy[lang];
  const resources = [
    [g.help, publicPath(lang, "/help")], [c.nav[3], publicPath(lang, "/privacy")],
    [g.status, "https://github.com/TIMBENCOMPANY/fakturas-status/actions"],
  ];
  return <article className="mk-wrap brand-page contact-page">
    <header className="brand-intro"><h1>{g.contact}</h1><p>{t.contactDescription}</p></header>
    <div className="brand-contact-grid">
      <section className="brand-mail">
        <EnvelopeSimple size={32} aria-hidden="true"/>
        <h2>{t.support}</h2>
        <a href={`mailto:${contactEmail}`}><bdi dir="ltr">{contactEmail}</bdi></a>
        <p>{contactCopy[lang].contact}</p>
        <p>{g.contactIntro}</p>
      </section>
      <section className="brand-resources"><h2>{g.resources}</h2>
        {resources.map(([label, href], i) => <a key={href} href={href}>
          <div><strong>{label}</strong><p>{t.resources[i]}</p></div>
          <ArrowUpRight size={18} aria-hidden="true"/>
        </a>)}
      </section>
    </div>
    <section className="brand-social"><h2>{contactCopy[lang].social}</h2><SocialLinks lang={lang} labels/></section>
  </article>;
}
