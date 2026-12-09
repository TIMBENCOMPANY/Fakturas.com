import { useMemo, type CSSProperties } from "react";
import { calculate, money, type Draft } from "./model";
import { templateFor } from "./templates";
import { headerPalette } from "./template-header";
import { documentDate, documentText, documentLanguage } from "./language";
import { BrandMark } from "./brand";
import { PreviewHeader } from "./preview-header";
import { PreviewStage } from "./preview-stage";
import { PaperRules } from "./paper-rules";
import { documentTitle, displaysDueDate, printLabels, totalTitle } from "./document-style";
import { documentQr } from "./qr";
import "./print-layout.css";

/* Numeric columns keep the same fixed measures as the PDF. Leave room for
   currency marks and wide digits when a maximum-length amount is entered. */
const columnWidths = [200,52,83,43,40,97];
function cellSize(value:string,index:number,size:number) {
  const textWidth = [...value].reduce((width,char) =>
    width + (/[0-9]/.test(char) ? .58 : /[.,\s\u200e\u200f]/u.test(char) ? .28 : .7),0);
  const points=Math.min(size,(columnWidths[index]-10)/Math.max(1,textWidth));
  return {fontSize:`calc(${points} * var(--pt))`};
}

export function Preview({ draft:d, number }: { draft:Draft;number?:string }) {
  const lang=documentLanguage(d.language);
  const t=documentText(lang);
  const rtl=lang==="ar";
  const style=templateFor(d.template);
  const labels=printLabels(lang);
  const qr=useMemo(()=>documentQr(d.qrUrl),[d.qrUrl]);
  const palette=headerPalette(d.accent,d.mode);
  let totals;
  try { totals=calculate(d.items,d.currency); } catch { totals=null; }
  const seller={label:t(style.family?"Issued by":"From"),name:d.seller || t("Your business"),address:d.sellerAddress,email:""};
  const client={label:t(style.family?"Billed to":"Bill to"),name:d.client || t("Client name"),address:d.clientAddress,email:d.email};
  const parties=style.recipientFirst?[client,seller]:[seller,client];
  const qrBlock=qr && <figure className="print-addition print-qr"><svg role="img" aria-label={labels.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges">
    <rect width={qr.size} height={qr.size} fill="white"/><path fill="black" d={qr.runs.map(run=>`M${run.x} ${run.y}h${run.length}v1h-${run.length}z`).join("")}/>
  </svg>{!style.family && <figcaption><bdi dir="ltr">{new URL(qr.target).host}</bdi></figcaption>}</figure>;
  const totalLabels={subtotal:t("Subtotal"),discount:t("Discount"),vat:t("VAT"),total:totalTitle(d,lang)+" ("+d.currency+")"};
  return <PreviewStage lang={lang}>
    <article className="invoice-paper print-sheet" lang={lang} dir={rtl?"rtl":"ltr"}
      data-paper={d.paper || "A4"} data-mode={d.mode || "light"} data-column-head={style.columnHead}
      data-signature-family={style.family || undefined}
      data-table-style={style.tableStyle} data-tinted-total={style.tintedTotal || undefined}
      style={{"--accent":palette.fill.accent,"--accent-ink":palette.text.onAccent,"--paper-ink":palette.text.ink,
        "--paper-accent-text":palette.text.accent,"--paper-tint":palette.fill.tint,"--paper-rule":palette.fill.rule,"--item-leading":style.itemLeading,"--item-gap":style.itemGap} as CSSProperties}
      aria-label={t("Document preview")}>
      <div className="print-canvas">
        {d.mode!=="eco" && <PaperRules template={d.template}/>}
        <PreviewHeader template={style.id} mode={d.mode} accent={d.accent} rtl={rtl} title={documentTitle(d,lang)}
          seller={style.family ? d.seller : seller.name} number={number || t("Draft")} logo={d.logo} imprint={t("Created with Fakturas").toLocaleUpperCase(lang)}/>
        <div className="print-body">
          {!style.family && <div className="print-dates">
            <div><small>{t("Issued")}</small><bdi>{documentDate(d.date,lang)}</bdi></div>
            {displaysDueDate(d) && <div><small>{t(d.kind==="quote"?"Valid until":"Due date")}</small><bdi>{documentDate(d.due,lang)}</bdi></div>}
          </div>}
          <div className="print-parties">{parties.map(p=><section key={p.label}>
            <div>
            <small>{p.label.toLocaleUpperCase(lang)}</small><strong><bdi>{p.name}</bdi></strong>
            {p.address && <p><bdi>{p.address}</bdi></p>}
            {p.email && <p><bdi dir="ltr">{p.email}</bdi></p>}
            </div>
            {style.family && (p===seller || displaysDueDate(d)) && <p className="print-party-date">
              {p===seller?t("Issue date"):t(d.kind==="quote"?"Valid until":"Due date")} · <bdi>{documentDate(p===seller?d.date:d.due,lang)}</bdi>
            </p>}
          </section>)}</div>
          <table className="print-items">
            <colgroup>{columnWidths.map((width,i)=><col key={i} style={{width:100*width/515+"%"}}/>)}</colgroup>
            <thead><tr>{(["Description","Qty","Unit price","Discount","VAT","Amount"] as const).map((label,i)=><th key={label} scope="col" style={cellSize(t(label),i,i===3?8:9)}>{t(label)}</th>)}</tr></thead>
            <tbody>{d.items.map((row,i)=><tr key={i}>
              <td><bdi>{row.description || t("Line item")}</bdi></td>
              <td style={cellSize(row.quantity,1,8)}><bdi dir="ltr">{row.quantity}</bdi></td><td style={cellSize(row.price,2,8)}><bdi dir="ltr">{row.price}</bdi></td>
              <td><bdi dir="ltr">{row.discount}%</bdi></td><td><bdi dir="ltr">{row.vat}%</bdi></td>
              <td style={cellSize(totals?money(totals.lines[i],d.currency,lang):"—",5,8)}><bdi>{totals?money(totals.lines[i],d.currency,lang):"—"}</bdi></td>
            </tr>)}</tbody>
          </table>
          <div className="print-settlement">{style.family && qrBlock}
            <dl className="invoice-totals print-summary">{(["subtotal","discount","vat","total"] as const).map(key=>
              <div key={key}><dt>{totalLabels[key]}</dt><dd><bdi>{totals?money(key==="discount"?-totals[key]:totals[key],d.currency,lang):"—"}</bdi></dd></div>)}</dl>
          </div>
          {d.notes && <section className="print-addition"><small>{t("Notes").toLocaleUpperCase(lang)}</small><p><bdi>{d.notes}</bdi></p></section>}
          {d.paymentDetails && <section className="print-addition"><small>{labels.payment}</small><p><bdi>{d.paymentDetails}</bdi></p></section>}
          {!style.family && qrBlock}
          {d.signature && <section className="print-addition print-signature"><small>{labels.signature}</small><p><bdi>{d.signature}</bdi></p></section>}
        </div>
        <footer className="paper-imprint">{!style.family && <BrandMark size={16}/>}<span dir="ltr">Fakturas.com</span><span className="print-sheet-count" dir="ltr">1 / 1</span></footer>
      </div>
    </article>
  </PreviewStage>;
}
