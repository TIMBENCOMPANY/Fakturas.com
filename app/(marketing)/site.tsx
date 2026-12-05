import {publicAnalyticsEnabled} from "@/lib/analytics/enabled";
import {PreviewDialog} from "./preview-dialog";
import {ThemeControl} from "../theme-control";
import {guide, guidePaths} from "@/lib/i18n/public-guide";
import {contactCopy, contactEmail, officialProfiles} from "@/lib/i18n/public-contact";
import {currencies} from "@/lib/documents/model";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";
import { GlobeHemisphereWest } from "@phosphor-icons/react/dist/ssr/GlobeHemisphereWest";
import { TrendUp } from "@phosphor-icons/react/dist/ssr/TrendUp";
import { Pricing } from "./pricing/plans";
import { productCopy } from "./product-copy";
import { languages, publicLanguages, publicPath, productPath, publicAlternates, type PublicLanguage } from "@/lib/i18n/public-site";
import { copy } from "./copy";
import { launchTerms } from "@/lib/i18n/launch-terms";
import { ToolPage, toolPageInfo } from "./tools/content";
import { toolLabels } from "@/lib/i18n/invoice-tools";
import { TemplateCard, Sheet, templates } from "./template-library";
import "./marketing.css";
import "./public-shell.css";
import "./product.css";
import "./polish.css";

type Props = {lang: PublicLanguage, path: string};
const origin = "https://fakturas.com";
const icons = [FileText, Stack, GlobeHemisphereWest, TrendUp];

export function siteMetadata({lang,path}: Props): Metadata {
  const c = copy[lang];
  const index = templates.findIndex(t => path === "/templates/" + t.id);
  const home = path === "/";
  const tool = path === "/terms"
    ? {title: launchTerms[lang].title, description: launchTerms[lang].sections[0][1]}
    : toolPageInfo(lang,path);
  const info=guideEntry(lang,path);
  const title = info?.[0] ?? tool?.title ?? (home ? "FAKTURAS | " + c.hero.slice(0,2).join(" ") : index >= 0 ? c.library[7] + " · " + templates[index].name : path === "/templates" ? c.library[3] : path === "/pricing" ? c.plans[0] : c.privacy);
  const description = info?.[1] ?? tool?.description ?? (home ? c.hero[2] : index >= 0 ? c.details[index] : path === "/templates" ? c.library[4] : path === "/pricing" ? productCopy[lang].pricing : c.policy[0][1]);
  return {title: home ? {absolute: title} : title, description, alternates: publicAlternates(lang,path), openGraph:{type:"website",siteName:"FAKTURAS",title,description,url:origin + publicPath(lang,path),locale:lang}, icons:{icon:"/brand/fakturas-mark.png"}};
}

function guideEntry(lang:PublicLanguage,path:string) {
  const g=guide[lang];
  const entries=[[g.about,g.aboutIntro],[g.help,g.helpIntro],[g.contact,g.contactIntro],[g.faq,g.faqIntro]];
  return entries[guidePaths.findIndex(item=>item===path)];
}

function Brand({lang}: {lang: PublicLanguage}) {
  return <Link prefetch={false} className="mk-brand" href={publicPath(lang,"/")} aria-label={copy[lang].a11y[3]}><Image src="/brand/fakturas-mark.png" alt="" width={36} height={36}/><span>FAKTURAS</span></Link>;
}

function ContactEmail() {
  return <a href={`mailto:${contactEmail}`}><bdi dir="ltr">{contactEmail}</bdi></a>;
}

function ContactSection({lang, purpose}: {lang: PublicLanguage; purpose: "contact" | "privacy" | "terms"}) {
  return <section className="contact-section">
    {purpose !== "contact" && <h2>{guide[lang].contact}</h2>}
    <p>{contactCopy[lang][purpose]}</p>
    <ContactEmail/>
  </section>;
}

function Shell({lang,path,children}: Props & {children: ReactNode}) {
  const c = copy[lang];
  const g=guide[lang];
  const menu = {en:"Menu",fr:"Menu",es:"Menú",ar:"القائمة",de:"Menü"}[lang];
  const links = ["/tools","/templates","/pricing"].map((href,i) =>
    <Link key={href} prefetch={false} href={publicPath(lang,href)} aria-current={path === href ? "page" : undefined}>{c.nav[i]}</Link>);
  return <div className="mk" lang={lang} dir={lang === "ar" ? "rtl":"ltr"}>
    <a className="mk-skip" href="#content">{c.a11y[0]}</a>
    <header className="mk-header"><div className="mk-wrap mk-nav"><Brand lang={lang}/>
      <nav className="mk-desktop-links" aria-label={c.a11y[1]}>{links}</nav>
      <div className="mk-account"><ThemeControl label={g.light}/><details name="site-menu" className="mk-languages"><summary aria-label={lang.toUpperCase() + " · " + c.nav[5]}><GlobeHemisphereWest size={17}/><span>{lang.toUpperCase()}</span></summary><div>{publicLanguages.map(l => <Link prefetch={false} key={l} href={publicPath(l,path)} hrefLang={l} lang={l} dir={l === "ar" ? "rtl":"ltr"} aria-current={l === lang ? "page":undefined}>{languages[l]}</Link>)}</div></details>
      <Link prefetch={false} className="mk-btn mk-nav-btn" href={productPath(lang,"/generator")}>{c.nav[4]}</Link>
      <details className="mk-mobile-menu" name="site-menu"><summary aria-label={menu}><i aria-hidden="true"/></summary>
        <nav aria-label={c.a11y[1]}>{links}<Link href={publicPath(lang,"/help")}>{g.help}</Link><Link prefetch={false} href={productPath(lang,"/generator")}>{c.nav[4]}</Link></nav>
      </details></div>
    </div></header>
    <main id="content" tabIndex={-1}>{children}</main>
    <footer className="mk-footer"><div className="mk-wrap footer-columns">
      <div><Brand lang={lang}/><details className="footer-language"><summary>{c.nav[5]} · {languages[lang]}</summary>{publicLanguages.map(l=><a key={l} href={publicPath(l,path)} hrefLang={l} lang={l} dir="auto">{languages[l]}</a>)}</details></div>
      {([[g.product,[[c.nav[4],productPath(lang,"/generator")],[c.nav[0],publicPath(lang,"/tools")],[c.nav[1],publicPath(lang,"/templates")],[c.nav[2],publicPath(lang,"/pricing")]]],
        [g.resources,[[g.about,publicPath(lang,"/about")],[g.help,publicPath(lang,"/help")],[g.faq,publicPath(lang,"/faq")],[g.contact,publicPath(lang,"/contact")]]],
        [g.legal,[[c.nav[3],publicPath(lang,"/privacy")],[launchTerms[lang].title,publicPath(lang,"/terms")]]]
      ] as const).map(([label,items])=><nav key={label} aria-label={label}><strong>{label}</strong>{items.map(([name,href])=><a key={href} href={href}>{name}</a>)}</nav>)}
      <div className="footer-base">
        <ContactEmail/>
        <nav className="footer-social" aria-label={contactCopy[lang].social}>
          {officialProfiles.map(profile => <a key={profile.url} href={profile.url} rel="me">{profile.name}</a>)}
        </nav>
        <a href="https://github.com/TIMBENCOMPANY/Fakturas.com">GitHub ↗</a><a href="https://github.com/TIMBENCOMPANY/fakturas-status/actions">{g.status} ↗</a>
      </div>
    </div></footer>
  </div>;
}

function JsonLd({value}: {value:object}) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(value).replace(/</g,"\\u003c")}}/>;
}

function Home({lang}: {lang:PublicLanguage}) {
  const c = copy[lang];
  const v = productCopy[lang];
  const faq = c.faq;
  return <>
    <JsonLd value={{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":origin+"/#organization",name:"FAKTURAS",url:origin+"/",logo:origin+"/brand/fakturas-mark.png",email:contactEmail,sameAs:officialProfiles.map(profile=>profile.url)},{"@type":"WebApplication",name:"FAKTURAS",url:origin+publicPath(lang,"/"),inLanguage:lang,applicationCategory:"BusinessApplication",operatingSystem:"Web",featureList:c.features.map(([title])=>title),publisher:{"@id":origin+"/#organization"}}]}}/>
    <section className="mk-hero"><div className="mk-wrap mk-hero-grid"><div className="mk-intro">
      <h1>{c.hero[0]}<br/><em>{c.hero[1]}</em></h1><p>{c.hero[2]}</p>
      <div className="mk-actions"><Link prefetch={false} className="mk-btn" href={productPath(lang,"/generator")}>{c.hero[3]} <ArrowRight size={17} weight="bold"/></Link><Link prefetch={false} className="mk-secondary" href={publicPath(lang,"/tools")}>{toolLabels[lang].hub}</Link></div>
      <div className="mk-assurance"><Check size={15} weight="bold"/>{c.hero[4]}</div>
    </div><figure className="product-display product-workbench">
      <figcaption><span><FileText size={16}/>{c.features[0][0]}</span><b>PDF</b></figcaption>
      <div className="product-document"><Sheet lang={lang} template={templates[0]}/></div>
      <div className="product-spec"><span><i/>Signature</span><fieldset className="mode-switch"><legend className="sr-only">{c.features[0][0]}</legend>{v.modes.map((label,i)=><label key={label}><input type="radio" name="sample-mode" value={["light","dark","eco"][i]} defaultChecked={i===0}/><span>{label}</span></label>)}</fieldset></div>
    </figure></div></section>
    <dl className="mk-wrap product-facts">{[[guide[lang].templates,templates.length],[guide[lang].currencies,Object.keys(currencies).length],[guide[lang].languages,publicLanguages.length]].map(([label,n])=><div key={label}><dt>{label}</dt><dd>{new Intl.NumberFormat(lang).format(Number(n))}</dd></div>)}</dl>
    <section className="mk-features" id="product" aria-label={c.nav[0]}><div className="mk-wrap mk-feature-grid">{c.features.map(([title,body],i)=>{const Icon=icons[i];return <article key={title}><Icon weight="duotone" size={25}/><h2>{title}</h2><p>{body}</p></article>})}</div></section>
    <section className="mk-wrap mk-library"><div className="mk-sectionhead"><h2>{c.library[0]} <em>{c.library[1]}</em></h2><Link prefetch={false} className="mk-secondary" href={publicPath(lang,"/templates")}>{c.library[2]} <ArrowRight size={16}/></Link></div><div className="mk-cards">{templates.slice(0,3).map(t=><TemplateCard lang={lang} key={t.id} template={t}/>)}</div></section>
    <section className="guide-section"><div className="mk-wrap guide-inner"><div><h2>{v.how}</h2><Link prefetch={false} className="mk-btn" href={productPath(lang,"/generator")}>{c.hero[3]} <ArrowRight size={16}/></Link></div><ol>{v.steps.map(([title,body],i)=><li key={title}><span aria-hidden="true">{new Intl.NumberFormat(lang,{minimumIntegerDigits:2}).format(i+1)}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol></div></section>
    <section className="mk-wrap mk-questions"><h2>{c.faqHeading}</h2>{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <JsonLd value={{"@context":"https://schema.org","@type":"FAQPage",inLanguage:lang,mainEntity:faq.map(([name,text])=>({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}}))}}/>
  </>;
}

export function PublicPage({lang,path}: Props) {
  const c = copy[lang];
  let content: ReactNode;
  if (path === "/") content = <Home lang={lang}/>;
  else if (guideEntry(lang,path)) {
    const [title,intro]=guideEntry(lang,path);
    const g=guide[lang];
    content=<article className="mk-wrap mk-interior mk-policy guide-page"><h1>{title}</h1><p>{intro}</p>
      {path==="/contact" && <ContactSection lang={lang} purpose="contact"/>}
      {path==="/about" && <section><h2>{c.features[0][0]}</h2><p>{productCopy[lang].pricing}</p><a className="mk-btn" href={productPath(lang,"/generator")}>{c.hero[3]}</a></section>}
      {path==="/help" && <ol>{productCopy[lang].steps.map(([name,body])=><li key={name}><h2>{name}</h2><p>{body}</p></li>)}</ol>}
      {path==="/faq" && <>{c.faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}<JsonLd value={{"@context":"https://schema.org","@type":"FAQPage",mainEntity:c.faq.map(([name,text])=>({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}}))}}/></>}
      <div className="guide-links">{(path==="/help"?[[g.faq,"/faq"],[c.nav[4],productPath(lang,"/generator")]]:[[g.help,"/help"],[c.nav[3],"/privacy"]]).map(([label,href])=><a key={href} href={href.startsWith("/generator")?href:publicPath(lang,href)}>{label} →</a>)}
      {path==="/contact" && <a href="https://github.com/TIMBENCOMPANY/fakturas-status/actions">{g.status} ↗</a>}</div></article>;
  }
  else if (toolPageInfo(lang,path)) content = <ToolPage lang={lang} path={path}/>;
  else if (path === "/pricing") content = <Pricing lang={lang}/>;
  else if (path === "/privacy") content = <article className="mk-wrap mk-interior mk-policy">
    <h1>{c.privacy}</h1>
    {c.policy.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}
    <section><h2>{c.analytics.title}</h2><p>{publicAnalyticsEnabled() ? c.analytics.enabled : c.analytics.disabled}</p>
      <a href="https://policies.google.com/privacy" rel="noreferrer">{c.analytics.provider}</a>
    </section>
    <ContactSection lang={lang} purpose="privacy"/>
  </article>;
  else if (path === "/terms") content = <article className="mk-wrap mk-interior mk-policy">
    <h1>{launchTerms[lang].title}</h1>
    {launchTerms[lang].sections.map(([title,body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
    <ContactSection lang={lang} purpose="terms"/>
    <Link href={publicPath(lang,"/privacy")}>{c.privacy}</Link>
  </article>;
  else if (path === "/templates") content = <section className="mk-wrap mk-interior"><h1>{c.library[3]}</h1><p>{c.library[4]}</p><div className="mk-cards">{templates.map(t=><TemplateCard key={t.id} lang={lang} template={t}/>)}</div></section>;
  else {
    const index = templates.findIndex(t=>path === "/templates/"+t.id);
    if (index < 0) throw Error("Unknown template route.");
    const t = templates[index];
    content = <section className="mk-wrap mk-interior"><JsonLd value={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[[publicPath(lang,"/"),"FAKTURAS"],[publicPath(lang,"/templates"),c.library[3]],[publicPath(lang,path),t.name]].map(([href,name],i)=>({"@type":"ListItem",position:i+1,item:origin+href,name}))}}/>
      <Link prefetch={false} className="mk-back" href={publicPath(lang,"/templates")}><ArrowLeft/>{c.library[5]}</Link><div className="mk-detail"><div><div className="mk-kicker"><i/>{c.library[7]}</div><h1>{t.name}<em>.</em></h1><p>{c.details[index]}</p><Link prefetch={false} data-select-template="" className="mk-btn" href={productPath(lang,"/generator?template="+t.id)}>{c.library[6]} <ArrowRight size={17}/></Link><PreviewDialog label={guide[lang].preview} title={t.name} close={{en:"Close",fr:"Fermer",es:"Cerrar",ar:"إغلاق",de:"Schließen"}[lang]}><Sheet lang={lang} template={t}/></PreviewDialog></div><Sheet lang={lang} template={t}/></div>
    </section>;
  }
  const url = origin + publicPath(lang,path);
  return <Shell lang={lang} path={path}>
    <JsonLd value={{"@context":"https://schema.org","@type":"WebPage","@id":url+"#webpage",url,inLanguage:lang}}/>
    {content}
  </Shell>;
}
