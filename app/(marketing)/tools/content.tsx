import {guide} from "@/lib/i18n/public-guide";
import {Receipt} from "@phosphor-icons/react/dist/ssr/Receipt";
import {NotePencil} from "@phosphor-icons/react/dist/ssr/NotePencil";
import {FileMinus} from "@phosphor-icons/react/dist/ssr/FileMinus";
import {FileDashed} from "@phosphor-icons/react/dist/ssr/FileDashed";
import {ChartLineUp} from "@phosphor-icons/react/dist/ssr/ChartLineUp";
import {Scales} from "@phosphor-icons/react/dist/ssr/Scales";
import Link from "next/link";
import Image from "next/image";
import examples from "@/lib/i18n/tool-examples.json";
import styles from "./example.module.css";
import { toolLabels, toolSlugs } from "@/lib/i18n/invoice-tools";
import { documentKind, extraTool } from "@/lib/i18n/additional-tools";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { Calculator, BusinessCalculator } from "./calculator-loader";
import { copy } from "../copy";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { Calculator as CalculatorIcon } from "@phosphor-icons/react/dist/ssr/Calculator";
import { Percent } from "@phosphor-icons/react/dist/ssr/Percent";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";

export function toolPageInfo(lang: PublicLanguage, path: string) {
  const text = toolLabels[lang];
  const extra=path.startsWith("/tools/") ? extraTool(lang,path.slice(7)) : undefined;
  const example = examples.find(e => e.lang === lang && path === "/tools/"+e.kind+"-generator");
  if (example) return {title:example.title, description:example.intro};
  if (extra) return {title:extra[0],description:extra[1]};
  if (path === "/tools") return { title: text.hub, description: text.intro };
  if (path === "/tools/vat-calculator") return { title: text.vat, description: text.vatIntro };
  if (path === "/tools/invoice-discount-calculator") return { title: text.discount, description: text.discountIntro };
  return null;
}

export function ToolPage({ lang, path }: { lang: PublicLanguage; path: string }) {
  const text = toolLabels[lang];
  const info = toolPageInfo(lang,path);
  if (!info) throw Error("Unknown invoice tool");
  const slug = path.split("/")[2] ?? "";
  const extra = extraTool(lang,slug);
  const kind = documentKind(slug);
  const example = examples.find(e => e.lang === lang && e.kind === kind);
  const generator = <Link className="mk-secondary" href={productPath(lang,"/generator")}>{copy[lang].nav[4]}</Link>;
  return <section className="mk-wrap mk-interior mk-tool-page">
    {slug && <Link className="mk-back" href={publicPath(lang,"/tools")}>{text.hub}</Link>}
    <h1>{info.title}</h1>
    <p>{info.description}</p>
    {example ? <div className={styles.spread}>
      <div>
        <Link prefetch={false} className="mk-btn" href={productPath(lang,"/generator?doc="+kind)}>{example.cta} <ArrowUpRight size={17} aria-hidden="true"/></Link>
        <section className="mk-tool-example">
          <h2>{example.heading}</h2>
          <p>{example.story}</p>
          <p>{example.instructions}</p>
        </section>
        <Link className={styles.related} href={publicPath(lang,"/tools/"+example.relatedSlug)}>{example.related}</Link>
      </div>
      <figure className={styles.specimen}>
        <Image unoptimized src={"/templates/samples/"+lang+"/"+kind+"-example.webp"} width={679} height={960} alt={example.alt}/>
        <figcaption>{example.caption}</figcaption>
      </figure>
    </div> : extra ? <>
      {(slug === "sales-tax-calculator" || slug === "profit-margin-calculator") && <BusinessCalculator lang={lang} tool={slug}/>}
      <div className="mk-tool-example"><p>{extra[2]}</p></div>
      {kind && <Link prefetch={false} className="mk-btn" href={productPath(lang,"/generator?doc="+kind)}>{extra[0]} <ArrowUpRight size={17} aria-hidden="true"/></Link>}
    </> : slug === "vat-calculator" || slug === "invoice-discount-calculator" ? <>
      <Calculator labels={text} lang={lang} tool={slug}/>
      <section className="mk-tool-example">
        <h2>{text.example}</h2>
        <p>{slug === "vat-calculator" ? text.vatExample : text.discountExample}</p>
        <p>{text.rounding}</p>
      </section>
    </> : <ToolDirectory lang={lang}/>}
    {slug && !kind && generator}
  </section>;
}

const toolIcons = {"quote-generator":NotePencil,"receipt-generator":Receipt,"proforma-invoice-generator":FileDashed,"credit-note-generator":FileMinus,"vat-calculator":CalculatorIcon,"invoice-discount-calculator":Percent,"sales-tax-calculator":Scales,"profit-margin-calculator":ChartLineUp};
function ToolDirectory({lang}:{lang:PublicLanguage}) {
  const g=guide[lang],c=copy[lang];
  const tools=toolSlugs.map(slug=>{
    const path="/tools/"+slug;
    return {...toolPageInfo(lang,path)!,href:publicPath(lang,path),doc:Boolean(documentKind(slug)),Icon:toolIcons[slug as keyof typeof toolIcons]};
  });
  const invoice={title:c.nav[4],description:c.features[0][1],href:productPath(lang,"/generator"),Icon:FileText};
  return <>{[ {title:g.generators,items:[invoice,...tools.filter(tool=>tool.doc)]}, {title:g.calculators,items:tools.filter(tool=>!tool.doc)} ].map(group=><section key={group.title} className="tool-group"><h2>{group.title}</h2><div className="tool-collection">{group.items.map(({href,title,description,Icon})=><article key={href}><Icon size={24} aria-hidden="true"/><h3><Link href={href} prefetch={false}>{title} <ArrowUpRight size={15}/></Link></h3><p>{description}</p></article>)}</div></section>)}<a className="directory-library" href={publicPath(lang,"/templates")}><Stack size={20}/>{c.library[3]} <ArrowUpRight size={16}/></a></>;
}
