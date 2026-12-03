import type { CSSProperties } from "react";
import { calculate, money, type Draft } from "./model";
import { foregroundOn, templateFor } from "./templates";
import { documentDate, documentText, documentLanguage } from "./language";
import { BrandMark } from "./brand";
import { PaperRules } from "./paper-rules";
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
          "--accent-ink": foregroundOn(d.accent),
        } as CSSProperties
      }
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-paper={d.paper || "A4"}
      aria-label={t("Document preview")}
    >
      <PaperRules template={style.id}/>
      <header>
        <small>{d.seller || t("Your business")}</small>
        <h2>{t(d.kind === "quote" ? "Quote" : "Invoice")}</h2>
        <b>{number || t("Draft")}</b>
      </header>
      <div className="invoice-dates">
        <span>
          {t("Issued")} <strong>{documentDate(d.date, lang)}</strong>
        </span>
        <span>
          {t(d.kind === "quote" ? "Valid until" : "Due date")}{" "}
          <strong>{documentDate(d.due, lang)}</strong>
        </span>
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
            <dt>{t(({ subtotal: "Subtotal", discount: "Discount", vat: "VAT", total: "Total" } as const)[k])}</dt>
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
      <footer className="paper-imprint">
        <BrandMark size={16} />
        <span>{t("Created with FAKTURAS")}</span>
      </footer>
    </article>
  );
}
