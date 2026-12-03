import { useMemo, type CSSProperties } from "react";
import { calculate, money, type Draft } from "./model";
import { foregroundOn, templateFor } from "./templates";
import { documentDate, documentText, documentLanguage } from "./language";
import { BrandMark } from "./brand";
import { PaperRules } from "./paper-rules";
import { documentTitle, displaysDueDate, printLabels, totalTitle } from "./document-style";
import { documentQr } from "./qr";
import "./print-layout.css";
export function Preview({
  draft: d,
  number,
}: {
  draft: Draft;
  number?: string;
}) {
  const lang = documentLanguage(d.language);
  const t = documentText(lang);
  const style = templateFor(d.template);
  const labels = printLabels(lang);
  const qr = useMemo(()=>documentQr(d.qrUrl),[d.qrUrl]);
  let totals;
  try {
    totals = calculate(d.items, d.currency);
  } catch {
    totals = null;
  }
  return (
    <article
      className={`invoice-paper paper-${style.layout} table-${style.tableStyle}`}
      data-tinted-columns={style.tintedColumns || undefined}
      data-tinted-total={style.tintedTotal || undefined}
      style={
        {
          "--accent": d.accent,
          "--print-title": style.headingSize/13+"rem",
          "--print-cell-padding": style.itemGap/16+"em",
          "--accent-ink": foregroundOn(d.accent),
        } as CSSProperties
      }
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-paper={d.paper || "A4"}
      data-mode={d.mode || "light"}
      aria-label={t("Document preview")}
    >
      <PaperRules template={style.id}/>
      <header>
        {d.logo?.startsWith("data:image/png;base64,") && (
          // A small inline customer-supplied logo is intentionally rendered locally.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="print-company-logo" src={d.logo} alt="" width={72} height={32}/>
        )}
        <small>{d.seller || t("Your business")}</small>
        <h2>{documentTitle(d,lang)}</h2>
        <b>{number || t("Draft")}</b>
      </header>
      <div className="invoice-dates">
        <span>
          {t("Issued")} <strong>{documentDate(d.date, lang)}</strong>
        </span>
        {displaysDueDate(d) && <span>
          {t(d.kind === "quote" ? "Valid until" : "Due date")}{" "}
          <strong>{documentDate(d.due, lang)}</strong>
        </span>}
      </div>
      <div className="invoice-parties">
        <section>
          <small>{t("From")}</small>
          <strong>{d.seller || t("Your business")}</strong>
          <p>{d.sellerAddress}</p>
        </section>
        <section>
          <small>{t("Bill to")}</small>
          <strong>{d.client || t("Client name")}</strong>
          <p>{d.clientAddress}</p>
          <p>{d.email}</p>
        </section>
      </div>
      <table>
        <thead>
          <tr>
            <th>{t("Item")}</th>
            <th>{t("Qty")}</th>
            <th>{t("Unit price")}</th>
            <th>{t("Amount")}</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((i, n) => (
            <tr key={n}>
              <td>
                {i.description || t("Line item")}
                <small>
                  {i.discount !== "0" && i.discount + "% " + t("Discount") + " · "}
                  {i.vat}% {t("VAT")}
                </small>
              </td>
              <td>{i.quantity}</td>
              <td>{i.price}</td>
              <td>{totals ? money(totals.lines[n], d.currency, lang) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="invoice-totals">
        {(["subtotal", "discount", "vat", "total"] as const).map((k) => (
          <div key={k}>
            <dt>{k === "total" ? totalTitle(d,lang) : t(({ subtotal: "Subtotal", discount: "Discount", vat: "VAT" } as const)[k])}</dt>
            <dd>
              {totals
                ? money(k === "discount" ? -totals[k] : totals[k], d.currency, lang)
                : "—"}
            </dd>
          </div>
        ))}
      </dl>
      {d.notes && (
        <section className="paper-notes">
          <small>{t("Notes")}</small>
          <p>{d.notes}</p>
        </section>
      )}
      {d.paymentDetails && <section className="print-addition"><small>{labels.payment}</small><p>{d.paymentDetails}</p></section>}
      {qr && <figure className="print-addition print-qr"><svg role="img" aria-label={labels.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} width="90" height="90" shapeRendering="crispEdges">
        <rect width={qr.size} height={qr.size} fill="white"/>
        <path fill="black" d={qr.runs.map(run=>`M${run.x} ${run.y}h${run.length}v1h-${run.length}z`).join("")}/>
      </svg><figcaption dir="ltr">{new URL(qr.target).host}</figcaption></figure>}
      {d.signature && <section className="print-addition print-signature"><small>{labels.signature}</small><p>{d.signature}</p></section>}
      <footer className="paper-imprint">
        <BrandMark size={16} />
        <span dir="ltr">Fakturas.com</span>
      </footer>
    </article>
  );
}
