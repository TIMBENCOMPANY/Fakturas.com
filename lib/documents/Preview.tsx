import type { CSSProperties } from "react";
import { calculate, money, type Draft } from "./model";
import { foregroundOn, templateFor } from "./templates";
import { BrandMark } from "./brand";
export function Preview({
  draft: d,
  number = "Draft",
}: {
  draft: Draft;
  number?: string;
}) {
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
      style={
        {
          "--accent": d.accent,
          "--accent-ink": foregroundOn(d.accent),
        } as CSSProperties
      }
      aria-label="Document preview"
    >
      <header>
        <small>{d.seller || "Your business"}</small>
        <h2>{d.kind === "quote" ? "Quote" : "Invoice"}</h2>
        <b>{number}</b>
      </header>
      <div className="invoice-dates">
        <span>
          Issued <strong>{d.date}</strong>
        </span>
        <span>
          {d.kind === "quote" ? "Valid until" : "Due date"}{" "}
          <strong>{d.due}</strong>
        </span>
      </div>
      <div className="invoice-parties">
        <section>
          <small>From</small>
          <strong>{d.seller || "Your business"}</strong>
          <p>{d.sellerAddress}</p>
        </section>
        <section>
          <small>Bill to</small>
          <strong>{d.client || "Client name"}</strong>
          <p>{d.clientAddress}</p>
          <p>{d.email}</p>
        </section>
      </div>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Unit price</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((i, n) => (
            <tr key={n}>
              <td>
                {i.description || "Line item"}
                <small>
                  {i.discount !== "0" && i.discount + "% discount · "}
                  {i.vat}% VAT
                </small>
              </td>
              <td>{i.quantity}</td>
              <td>{i.price}</td>
              <td>{totals ? money(totals.lines[n], d.currency) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="invoice-totals">
        {(["subtotal", "discount", "vat", "total"] as const).map((k) => (
          <div key={k}>
            <dt>{k === "vat" ? "VAT" : k}</dt>
            <dd>
              {totals
                ? money(k === "discount" ? -totals[k] : totals[k], d.currency)
                : "—"}
            </dd>
          </div>
        ))}
      </dl>
      {d.notes && (
        <section className="paper-notes">
          <small>Notes</small>
          <p>{d.notes}</p>
        </section>
      )}
      <footer className="paper-imprint">
        <BrandMark size={16} />
        <span>Created with FAKTURAS</span>
      </footer>
    </article>
  );
}
