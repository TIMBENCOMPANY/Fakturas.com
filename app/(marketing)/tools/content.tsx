import Link from "next/link";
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
  const generator = <Link className="mk-secondary" href={productPath(lang,"/generator")}>{copy[lang].nav[4]}</Link>;
  return <section className="mk-wrap mk-interior mk-tool-page">
    {slug && <Link className="mk-back" href={publicPath(lang,"/tools")}>{text.hub}</Link>}
    <h1>{info.title}</h1>
    <p>{info.description}</p>
    {extra ? <>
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
    </> : <div className="tool-collection">
      {[{href:productPath(lang,"/generator"),title:copy[lang].nav[4],description:copy[lang].features[0][1],Icon:FileText},
        {href:publicPath(lang,"/templates"),title:copy[lang].library[3],description:copy[lang].library[4],Icon:Stack},
        ...toolSlugs.map(tool => {
        const href = "/tools/" + tool;
        const toolInfo = toolPageInfo(lang,href)!;
        return {href:publicPath(lang,href),title:toolInfo.title,description:toolInfo.description,Icon:documentKind(tool)?FileText:tool.includes("discount")||tool.includes("margin")?Percent:CalculatorIcon};
      })].map(({href,title,description,Icon})=>
        <article key={href}>
          <Icon size={30} aria-hidden="true"/>
          <h2><Link prefetch={false} href={href}>{title}<ArrowUpRight aria-hidden="true" size={19}/></Link></h2>
          <p>{description}</p>
        </article>)}
    </div>}
    {slug && !kind && generator}
  </section>;
}
