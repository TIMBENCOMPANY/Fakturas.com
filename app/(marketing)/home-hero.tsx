import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { BrandMark } from "@/lib/documents/brand";
import { toolLabels } from "@/lib/i18n/invoice-tools";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { copy } from "./copy";

const sampleLabel = {
  en: "Sample invoice", fr: "Exemple de facture", es: "Ejemplo de factura",
  ar: "نموذج فاتورة", de: "Beispielrechnung",
};

export function HomeHero({ lang }: { lang: PublicLanguage }) {
  const c = copy[lang];
  const labels = c.sheet;
  const money = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  const services = [[labels[5], 1200], [labels[6], 1000]] as const;
  const total = services.reduce((sum, [, amount]) => sum + amount, 0);

  return <section className="invoice-hero">
    <div className="mk-wrap invoice-hero-grid">
      <div className="invoice-intro">
        <h1>{c.hero[0]}<br/><em>{c.hero[1]}</em></h1>
        <p>{c.hero[2]}</p>
        <div className="invoice-hero-actions">
          <Link prefetch={false} className="mk-btn" href={productPath(lang, "/generator")}>{c.hero[3]}<ArrowRight size={17} aria-hidden="true"/></Link>
          <Link prefetch={false} className="mk-secondary" href={publicPath(lang, "/tools")}>{toolLabels[lang].hub}</Link>
        </div>
      </div>
      <figure className="invoice-art" aria-label={sampleLabel[lang]}>
        <div className="invoice-art-page">
          <div className="invoice-art-brand"><BrandMark size={27}/>FAKTURAS</div>
          <div className="invoice-art-title"><strong>{labels[0]}</strong><bdi>INV–6624</bdi></div>
          <dl className="invoice-art-parties">
            <div><dt>{labels[1]}</dt><dd><bdi>North Studio</bdi></dd></div>
            <div><dt>{labels[2]}</dt><dd><bdi>Signature Studio</bdi></dd></div>
          </dl>
          <table className="invoice-art-items">
            <thead><tr><th scope="col">{labels[3]}</th><th scope="col">{labels[4]}</th></tr></thead>
            <tbody>{services.map(([label, amount]) => <tr key={label}><td>{label}</td><td><bdi>{money.format(amount)}</bdi></td></tr>)}</tbody>
            <tfoot><tr><th scope="row">{labels[7]}</th><td><bdi>{money.format(total)}</bdi></td></tr></tfoot>
          </table>
          <div className="invoice-art-foot"><bdi>Fakturas.com</bdi></div>
        </div>
      </figure>
    </div>
  </section>;
}
