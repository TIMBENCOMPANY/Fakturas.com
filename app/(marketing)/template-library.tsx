import Link from "next/link";
import { BrandMark } from "@/lib/documents/brand";
import { PaperRules } from "@/lib/documents/paper-rules";
import { foregroundOn } from "@/lib/documents/templates";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import type { CSSProperties } from "react";
import { templates } from "../../lib/documents/templates";
export { templates };
import {publicPath, type PublicLanguage} from "@/lib/i18n/public-site";
import {copy} from "./copy";
type Template = (typeof templates)[number];

export function Sheet({ template, lang }: { template: Template, lang: PublicLanguage }) {
  const labels = copy[lang].sheet;
  const money = new Intl.NumberFormat(lang,{style:"currency",currency:"USD"});
  return (
    <div
      className={`mk-mat mk-mat-${template.id}`}
      style={{
        "--sheet-accent": template.accent,
        "--accent-ink": foregroundOn(template.accent),
        "--sample-title": template.headingSize/5+"cqw",
        "--sample-row": template.itemGap/4+"%",
      } as CSSProperties}
      aria-hidden="true"
    >
      <div className={`mk-sheet sample-${template.layout} sample-${template.tableStyle}`}
        data-tinted-columns={template.tintedColumns || undefined} data-tinted-total={template.tintedTotal || undefined}>
        <PaperRules template={template.id}/>
        <div className="mk-sheet-brand">
          <BrandMark size={14} />
          FAKTURAS
        </div>
        <div className="mk-sheet-title">{labels[0]}</div>
        <div className="mk-sheet-id">INV–0024</div>
        <div className="mk-sheet-party">
          <span>
            {labels[1]}
            <br />
            <b>North Studio</b>
          </span>
          <span>
            {labels[2]}
            <br />
            <b>{template.name} Studio</b>
          </span>
        </div>
        <div className="mk-sheet-line mk-column-labels">
          <b>{labels[3]}</b>
          <b>{labels[4]}</b>
        </div>
        <div className="mk-sheet-line">
          <span>{labels[5]}</span>
          <span>{money.format(1200)}</span>
        </div>
        <div className="mk-sheet-line">
          <span>{labels[6]}</span>
          <span>{money.format(1000)}</span>
        </div>
        <div className="mk-sheet-line mk-sheet-total">
          <b>{labels[7]}</b>
          <b>{money.format(2200)}</b>
        </div>
        <div className="sample-imprint" dir="ltr">Fakturas.com</div>
      </div>
    </div>
  );
}
export function TemplateCard({ template, lang }: { template: Template, lang: PublicLanguage }) {
  return (
    <Link prefetch={false} href={publicPath(lang,`/templates/${template.id}`)} className="mk-card">
      <Sheet template={template} lang={lang} />
      <div className="mk-cardlabel">
        <h3>{template.name}</h3>
        <ArrowUpRight size={17} />
      </div>
    </Link>
  );
}
