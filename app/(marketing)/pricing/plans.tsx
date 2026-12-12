import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { Briefcase } from "@phosphor-icons/react/dist/ssr/Briefcase";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { toolLabels } from "@/lib/i18n/invoice-tools";
import { copy } from "../copy";
import { productCopy } from "../product-copy";

const labels = {
  en:["Free","Coming Soon"],fr:["Gratuit","Bientôt disponible"],es:["Gratis","Próximamente"],
  ar:["مجاني","قريبًا"],de:["Kostenlos","Demnächst"],
};
const tiers = [{name:"Starter",Icon:Stack},{name:"Pro",Icon:Briefcase},{name:"Business",Icon:Buildings}];
const planned = {
  en: ["Save clients and reuse invoice details.", "Turn quotes into invoices and track partial payments.", "Review balances and reports across your team."],
  fr: ["Enregistrez vos clients et réutilisez leurs coordonnées.", "Convertissez vos devis en factures et suivez les paiements partiels.", "Consultez les soldes et les rapports avec votre équipe."],
  es: ["Guarda clientes y reutiliza sus datos de facturación.", "Convierte presupuestos en facturas y registra pagos parciales.", "Consulta saldos e informes con tu equipo."],
  de: ["Kundendaten speichern und für weitere Rechnungen nutzen.", "Angebote in Rechnungen umwandeln und Teilzahlungen verfolgen.", "Offene Beträge und Berichte im Team prüfen."],
  ar: ["احفظ بيانات عملائك واستخدمها في الفواتير التالية.", "حوّل عروض الأسعار إلى فواتير وتابع الدفعات الجزئية.", "راجع الأرصدة والتقارير مع فريقك."],
};

export function Pricing({lang}: {lang:PublicLanguage}) {
  const c=copy[lang], tools=toolLabels[lang], [free,soon]=labels[lang];
  const generator=productPath(lang,"/generator");
  const features=[[generator,c.nav[4]],[publicPath(lang,"/templates"),c.library[3]],
    [publicPath(lang,"/tools/vat-calculator"),tools.vat],[publicPath(lang,"/tools/invoice-discount-calculator"),tools.discount]];
  return <section className="mk-wrap section-page">
    <header className="section-heading"><h1>{c.plans[0]}</h1><p>{productCopy[lang].pricing}</p></header>
    <div className="plan-comparison">
      <article className="available-plan">
        <h2><FileText size={26} aria-hidden="true"/>{free}</h2>
        <strong className="plan-status"><bdi>{new Intl.NumberFormat(lang,{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(0)}</bdi></strong>
        <ul>{features.map(([href,title])=><li key={href}><Check aria-hidden="true" size={18}/><Link prefetch={false} href={href}>{title}</Link></li>)}</ul>
        <Link prefetch={false} href={generator} className="mk-btn">{c.hero[3]} <ArrowRight aria-hidden="true" size={17}/></Link>
      </article>
      {tiers.map(({name,Icon},i)=>
        <article key={name}>
          <h2><Icon size={26} aria-hidden="true"/><bdi lang="en">{name}</bdi></h2>
          <span className="plan-status">{soon}</span>
          <p><strong>{productCopy[lang].planFit[i]}</strong>{planned[lang][i]}</p>
        </article>)}
    </div>
  </section>;
}
