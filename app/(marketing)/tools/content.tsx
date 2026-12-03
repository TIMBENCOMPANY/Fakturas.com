import Link from "next/link";
import { toolLabels, isToolSlug, toolSlugs } from "@/lib/i18n/invoice-tools";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { Calculator } from "./calculator-loader";
import { copy } from "../copy";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { Calculator as CalculatorIcon } from "@phosphor-icons/react/dist/ssr/Calculator";
import { Percent } from "@phosphor-icons/react/dist/ssr/Percent";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";

export function toolPageInfo(lang: PublicLanguage, path: string) {
  const text = toolLabels[lang];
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
  const generator = <Link className="mk-secondary" href={productPath(lang,"/generator")}>{copy[lang].nav[4]}</Link>;
  return <section className="mk-wrap mk-interior mk-tool-page">
    {isToolSlug(slug) && <Link className="mk-back" href={publicPath(lang,"/tools")}>{text.hub}</Link>}
    <h1>{info.title}</h1>
    <p>{info.description}</p>
    {isToolSlug(slug) ? <>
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
        return {href:publicPath(lang,href),title:toolInfo.title,description:toolInfo.description,Icon:tool==="vat-calculator"?CalculatorIcon:Percent};
      })].map(({href,title,description,Icon})=>
        <article key={href}>
          <Icon size={30} aria-hidden="true"/>
          <h2><Link prefetch={false} href={href}>{title}<ArrowUpRight aria-hidden="true" size={19}/></Link></h2>
          <p>{description}</p>
        </article>)}
    </div>}
    {isToolSlug(slug) && generator}
  </section>;
}
