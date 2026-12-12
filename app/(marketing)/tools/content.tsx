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
  if (!slug) return <section className="mk-wrap section-page tool-index">
    <header className="section-heading"><h1>{info.title}</h1><p>{info.description}</p></header>
    <ToolDirectory lang={lang}/>
  </section>;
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
    </> : null}
    {slug && !kind && generator}
  </section>;
}

const toolIcons = {"quote-generator":NotePencil,"receipt-generator":Receipt,"proforma-invoice-generator":FileDashed,"credit-note-generator":FileMinus,"vat-calculator":CalculatorIcon,"invoice-discount-calculator":Percent,"sales-tax-calculator":Scales,"profit-margin-calculator":ChartLineUp};
const summaries = {
  invoice:["Create a branded PDF with itemized charges.","Créez une facture PDF à votre image.","Crea un PDF con tu marca y tus partidas.","أنشئ فاتورة PDF بشعارك وبنود مفصّلة.","PDF mit Logo und Einzelposten erstellen."],
  "quote-generator":["Set out the work and estimated costs.","Détaillez la prestation et son coût estimé.","Detalla el trabajo y el coste previsto.","حدّد نطاق العمل والتكلفة المتوقعة.","Leistungen und geschätzte Kosten auflisten."],
  "receipt-generator":["Document a payment you received.","Confirmez la réception d’un paiement.","Justifica un pago recibido.","وثّق دفعة استلمتها.","Einen Zahlungseingang bestätigen."],
  "proforma-invoice-generator":["Share expected charges before a sale.","Présentez le montant prévu avant la vente.","Indica el importe antes de la venta.","اعرض المبلغ المتوقع قبل البيع.","Kosten vor dem Verkauf ausweisen."],
  "credit-note-generator":["Reduce the amount of a previous invoice.","Réduisez le montant d’une facture émise.","Reduce el importe de una factura emitida.","خفّض قيمة فاتورة سابقة.","Einen früheren Rechnungsbetrag mindern."],
  "vat-calculator":["See the net amount, VAT and total.","Calculez le montant HT, la TVA et le TTC.","Calcula la base, el IVA y el total.","احسب الصافي والضريبة والإجمالي.","Nettobetrag, Steuer und Brutto berechnen."],
  "invoice-discount-calculator":["Check the total after a discount and VAT.","Vérifiez le total après remise et TVA.","Calcula el total tras el descuento y el IVA.","احسب الإجمالي بعد الخصم والضريبة.","Endbetrag nach Rabatt und Steuer prüfen."],
  "sales-tax-calculator":["Apply a sales tax rate to a purchase.","Ajoutez la taxe de vente à un achat.","Aplica el impuesto sobre las ventas.","أضف ضريبة المبيعات إلى سعر الشراء.","Verkaufssteuer zum Kaufpreis addieren."],
  "profit-margin-calculator":["Compare cost, selling price and profit.","Comparez coût, prix de vente et bénéfice.","Compara coste, precio de venta y beneficio.","قارن التكلفة وسعر البيع والربح.","Kosten, Verkaufspreis und Gewinn vergleichen."],
} as const;

function ToolDirectory({lang}:{lang:PublicLanguage}) {
  const g=guide[lang], c=copy[lang];
  const column={en:0,fr:1,es:2,ar:3,de:4}[lang];
  const tools=toolSlugs.map(slug=>{
    const path="/tools/"+slug;
    const key=slug as keyof typeof toolIcons;
    return {title:toolPageInfo(lang,path)!.title,description:summaries[key][column],
      href:publicPath(lang,path),doc:Boolean(documentKind(slug)),Icon:toolIcons[key]};
  });
  const invoice={title:c.nav[4],description:summaries.invoice[column],href:productPath(lang,"/generator"),Icon:FileText};
  const groups=[
    {title:g.generators,items:[invoice,...tools.filter(tool=>tool.doc)]},
    {title:g.calculators,items:tools.filter(tool=>!tool.doc)},
  ];
  return <div className="tool-pairs">{groups.map((group,index)=>
    <section key={group.title} className="tool-group">
      <h2>{group.title}</h2>
      {group.items.map(({href,title,description,Icon})=>
        <article key={href}>
          <Icon size={24} aria-hidden="true"/>
          <div><h3><Link href={href} prefetch={false}>{title}</Link></h3><p>{description}</p></div>
          <ArrowUpRight size={17} aria-hidden="true"/>
        </article>)}
      {index===1 && <Link className="tool-library" href={publicPath(lang,"/templates")} prefetch={false}>
        <Stack size={24} aria-hidden="true"/>{c.library[3]}<ArrowUpRight size={17} aria-hidden="true"/>
      </Link>}
    </section>)}</div>;
}
