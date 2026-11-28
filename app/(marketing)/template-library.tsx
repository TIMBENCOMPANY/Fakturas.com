import Link from "next/link";
import { BrandMark } from "@/lib/documents/brand";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import type { CSSProperties } from "react";
import { templates } from "../../lib/documents/templates";
export { templates };
type Template = (typeof templates)[number];

export function Sheet({ template }: { template: Template }) {
  return (
    <div
      className={`mk-mat mk-mat-${template.id}`}
      style={{ "--sheet-accent": template.accent } as CSSProperties}
      aria-hidden="true"
    >
      <div className="mk-sheet">
        <div className="mk-sheet-brand">
          <BrandMark size={14} />
          FAKTURAS
        </div>
        <div className="mk-sheet-title">Invoice</div>
        <div className="mk-sheet-id">INV–0024</div>
        <div className="mk-sheet-party">
          <span>
            ISSUED TO
            <br />
            <b>North Studio</b>
          </span>
          <span>
            ISSUED BY
            <br />
            <b>{template.name} Studio</b>
          </span>
        </div>
        <div className="mk-sheet-line">
          <b>Description</b>
          <b>Amount</b>
        </div>
        <div className="mk-sheet-line">
          <span>Design services</span>
          <span>$1,200.00</span>
        </div>
        <div className="mk-sheet-line">
          <span>Brand strategy</span>
          <span>$1,000.00</span>
        </div>
        <div className="mk-sheet-line mk-sheet-total">
          <b>Total</b>
          <b>$2,200.00</b>
        </div>
      </div>
    </div>
  );
}
export function TemplateCard({ template }: { template: Template }) {
  return (
    <Link href={`/templates/${template.id}`} className="mk-card">
      <Sheet template={template} />
      <div className="mk-cardlabel">
        <h3>{template.name}</h3>
        <ArrowUpRight size={17} />
      </div>
    </Link>
  );
}
