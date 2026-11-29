import type { Metadata } from "next";
import { plans } from "@/lib/billing/plans";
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
import { languages, publicLanguages, publicPath, productPath, publicAlternates, type PublicLanguage } from "@/lib/i18n/public-site";
import { copy } from "./copy";
import { launchTerms } from "@/lib/i18n/launch-terms";
import { ToolPage, toolPageInfo } from "./tools/content";
import { toolLabels } from "@/lib/i18n/invoice-tools";
import ProductPreview from "./product-preview";
import { TemplateCard, Sheet, templates } from "./template-library";
import "./marketing.css";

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
  const title = tool?.title ?? (home ? "FAKTURAS | " + c.hero.slice(0,2).join(" ") : index >= 0 ? c.library[7] + " · " + templates[index].name : path === "/templates" ? c.library[3] : path === "/pricing" ? c.plans[0] : c.privacy);
  const description = tool?.description ?? (home ? c.hero[2] : index >= 0 ? c.details[index] : path === "/templates" ? c.library[4] : path === "/pricing" ? c.plans[1] : c.policy[0][1]);
  return {title: home ? {absolute: title} : title, description, alternates: publicAlternates(lang,path), openGraph:{type:"website",siteName:"FAKTURAS",title,description,url:origin + publicPath(lang,path),locale:lang}, icons:{icon:"/brand/fakturas-mark.png"}};
}

function Brand({lang}: {lang: PublicLanguage}) {
  return <Link prefetch={false} className="mk-brand" href={publicPath(lang,"/")} aria-label={copy[lang].a11y[3]}><Image src="/brand/fakturas-mark.png" alt="" width={36} height={36}/><span>FAKTURAS</span></Link>;
}

function Shell({lang,path,children}: Props & {children: ReactNode}) {
  const c = copy[lang];
  return <div className="mk" lang={lang} dir={lang === "ar" ? "rtl":"ltr"}>
    <a className="mk-skip" href="#content">{c.a11y[0]}</a>
    <header className="mk-header"><div className="mk-wrap mk-nav"><Brand lang={lang}/>
      <nav aria-label={c.a11y[1]}><Link prefetch={false} href={publicPath(lang,"/")+"#product"}>{c.nav[0]}</Link><Link prefetch={false} href={publicPath(lang,"/templates")}>{c.nav[1]}</Link><Link prefetch={false} href={publicPath(lang,"/pricing")}>{c.nav[2]}</Link></nav>
      <div className="mk-account"><details className="mk-languages"><summary aria-label={lang.toUpperCase() + " · " + c.nav[7]}><GlobeHemisphereWest size={17}/><span>{lang.toUpperCase()}</span></summary><div>{publicLanguages.map(l => <Link prefetch={false} key={l} href={publicPath(l,path)} hrefLang={l} lang={l} dir={l === "ar" ? "rtl":"ltr"} aria-current={l === lang ? "page":undefined}>{languages[l]}</Link>)}</div></details>
      <Link prefetch={false} className="mk-login" href={productPath(lang,"/login")}>{c.nav[3]}</Link><Link prefetch={false} className="mk-btn mk-nav-btn" href={productPath(lang,"/login")}>{c.nav[4]}</Link></div>
    </div></header>
    <main id="content" tabIndex={-1}>{children}</main>
    <footer className="mk-footer"><div className="mk-wrap">
      <Brand lang={lang}/><span>{c.footer}</span>
      <nav aria-label={c.a11y[2]}>
        <Link prefetch={false} href={productPath(lang,"/generator")}>{c.nav[6]}</Link>
        <Link prefetch={false} href={publicPath(lang,"/tools")}>{toolLabels[lang].hub}</Link>
        <Link prefetch={false} href={publicPath(lang,"/privacy")}>{c.nav[5]}</Link>
        <Link prefetch={false} href={publicPath(lang,"/terms")}>{launchTerms[lang].title}</Link>
        <Link prefetch={false} href={publicPath(lang,"/templates")}>{c.nav[1]}</Link>
        <Link prefetch={false} href={publicPath(lang,"/pricing")}>{c.nav[2]}</Link>
      </nav>
    </div></footer>
  </div>;
}

function JsonLd({value}: {value:object}) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(value).replace(/</g,"\\u003c")}}/>;
}

function Home({lang}: {lang:PublicLanguage}) {
  const c = copy[lang];
  return <>
    <JsonLd value={{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":origin+"/#organization",name:"FAKTURAS",url:origin+"/",logo:origin+"/brand/fakturas-mark.png"},{"@type":"WebApplication",name:"FAKTURAS",url:origin+publicPath(lang,"/"),inLanguage:lang,applicationCategory:"BusinessApplication",operatingSystem:"Web",featureList:c.features.map(([title])=>title),publisher:{"@id":origin+"/#organization"}}]}}/>
    <section className="mk-hero"><div className="mk-wrap mk-hero-grid"><div className="mk-intro">
      <h1>{c.hero[0]}<br/><em>{c.hero[1]}</em></h1><p>{c.hero[2]}</p>
      <div className="mk-actions"><Link prefetch={false} className="mk-btn" href={productPath(lang,"/generator")}>{c.hero[3]} <ArrowRight size={17} weight="bold"/></Link><Link prefetch={false} className="mk-secondary" href={productPath(lang,"/login")}>{c.nav[4]}</Link></div>
      <div className="mk-assurance"><Check size={15} weight="bold"/>{c.hero[4]}</div>
    </div><ProductPreview lang={lang}/></div></section>
    <section className="mk-features" id="product" aria-label={c.nav[0]}><div className="mk-wrap mk-feature-grid">{c.features.map(([title,body],i)=>{const Icon=icons[i];return <article key={title}><Icon weight="duotone" size={25}/><h2>{title}</h2><p>{body}</p></article>})}</div></section>
    <section className="mk-wrap mk-library"><div className="mk-sectionhead"><h2>{c.library[0]} <em>{c.library[1]}</em></h2><Link prefetch={false} className="mk-secondary" href={publicPath(lang,"/templates")}>{c.library[2]} <ArrowRight size={16}/></Link></div><div className="mk-cards">{templates.slice(0,3).map(t=><TemplateCard lang={lang} key={t.id} template={t}/>)}</div></section>
    <section className="mk-wrap mk-questions"><h2>{c.faqHeading}</h2>{c.faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
  </>;
}

export function PublicPage({lang,path}: Props) {
  const c = copy[lang];
  let content: ReactNode;
  if (path === "/") content = <Home lang={lang}/>;
  else if (toolPageInfo(lang,path)) content = <ToolPage lang={lang} path={path}/>;
  else if (path === "/pricing") content = <section className="mk-wrap mk-interior"><h1>{c.plans[0]}</h1><p>{c.plans[1]}</p><div className="mk-plans">{plans.map(({name,limit},i)=><article className="mk-plan" key={name}><h2>{name}</h2><p>{c.audience[i]}</p><strong>{i === 0 ? new Intl.NumberFormat(lang,{style:"currency",currency:"USD",maximumFractionDigits:0,minimumFractionDigits:0}).format(0) : c.plans[2]}</strong><ul><li>{new Intl.NumberFormat(lang).format(limit)} {c.plans[3]}</li><li>{c.features[0][0]}</li><li>{c.features[1][0]}</li><li>{c.plans[4]}</li></ul>{i === 0 ? <Link prefetch={false} className="mk-btn" href={productPath(lang,"/login")}>{c.nav[4]} <ArrowRight size={16}/></Link> : <p>{c.plans[5]}</p>}</article>)}</div></section>;
  else if (path === "/privacy") content = <article className="mk-wrap mk-interior mk-policy"><h1>{c.privacy}</h1>{c.policy.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}</article>;
  else if (path === "/terms") content = <article className="mk-wrap mk-interior mk-policy">
    <h1>{launchTerms[lang].title}</h1>
    {launchTerms[lang].sections.map(([title,body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
    <Link href={publicPath(lang,"/privacy")}>{c.privacy}</Link>
  </article>;
  else if (path === "/templates") content = <section className="mk-wrap mk-interior"><h1>{c.library[3]}</h1><p>{c.library[4]}</p><div className="mk-cards">{templates.map(t=><TemplateCard key={t.id} lang={lang} template={t}/>)}</div></section>;
  else {
    const index = templates.findIndex(t=>path === "/templates/"+t.id);
    if (index < 0) throw Error("Unknown template route.");
    const t = templates[index];
    content = <section className="mk-wrap mk-interior"><JsonLd value={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[[publicPath(lang,"/"),"FAKTURAS"],[publicPath(lang,"/templates"),c.library[3]],[publicPath(lang,path),t.name]].map(([href,name],i)=>({"@type":"ListItem",position:i+1,item:origin+href,name}))}}/>
      <Link prefetch={false} className="mk-back" href={publicPath(lang,"/templates")}><ArrowLeft/>{c.library[5]}</Link><div className="mk-detail"><div><div className="mk-kicker"><i/>{c.library[7]}</div><h1>{t.name}<em>.</em></h1><p>{c.details[index]}</p><Link prefetch={false} className="mk-btn" href={productPath(lang,"/generator?template="+t.id)}>{c.library[6]} <ArrowRight size={17}/></Link></div><Sheet lang={lang} template={t}/></div>
    </section>;
  }
  const url = origin + publicPath(lang,path);
  return <Shell lang={lang} path={path}>
    <JsonLd value={{"@context":"https://schema.org","@type":"WebPage","@id":url+"#webpage",url,inLanguage:lang}}/>
    {content}
  </Shell>;
}
