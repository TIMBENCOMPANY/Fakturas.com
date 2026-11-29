import Link from "next/link";
import { toolLabels, isToolSlug, toolSlugs } from "@/lib/i18n/invoice-tools";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { Calculator } from "./calculator-loader";
import { copy } from "../copy";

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
    </> : <div className="mk-tool-directory">
      {toolSlugs.map(tool => {
        const href = "/tools/" + tool;
        const toolInfo = toolPageInfo(lang,href)!;
        return <article key={tool}>
          <h2><Link href={publicPath(lang,href)}>{toolInfo.title}</Link></h2>
          <p>{toolInfo.description}</p>
        </article>;
      })}
    </div>}
    {generator}
  </section>;
}
