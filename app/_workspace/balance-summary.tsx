import { money, type Currency } from "@/lib/documents/model";
import { workspaceText } from "@/lib/i18n/workspace";
export type Summary = {
  currency: Currency;
  invoice_count: number;
  received: string;
  outstanding: string;
};
export function BalanceSummary({rows,locale}: {rows:Summary[];locale:string}) {
  const t = workspaceText(locale);
  return (
      <section className="ws-revenue-grid" aria-label={t("Revenue by currency")}>
        {rows.length ? (
          rows.map((s) => (
            <div className="ws-revenue" key={s.currency}>
              <h2>{t("Revenue in {currency}", {currency: s.currency})}</h2>
              <p>{t("Received")}</p>
              <strong className="ws-stat">
                {money(BigInt(s.received), s.currency, locale)}
              </strong>
              <dl>
                <div>
                  <dt>{t("Outstanding")}</dt>
                  <dd>
                    {money(BigInt(s.outstanding), s.currency, locale)}
                  </dd>
                </div>
                <div>
                  <dt>{t("Invoices issued")}</dt>
                  <dd>{s.invoice_count}</dd>
                </div>
              </dl>
            </div>
          ))
        ) : (
          <div className="ws-revenue">
            <h2>{t("No invoices yet")}</h2>
            <p>
              {t("Your paid and outstanding balances will appear here, grouped by currency.")}
            </p>
          </div>
        )}
      </section>
  );
}
