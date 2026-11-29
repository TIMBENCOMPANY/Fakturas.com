import { workspaceText, recordLabel } from "@/lib/i18n/workspace";
import { money, type Currency } from "@/lib/documents/model";
import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";
type Summary = {
  currency: Currency;
  invoice_count: number;
  received: string;
  outstanding: string;
};
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Revenue dashboard")};
}

export default async function Dashboard() {
  const { db, workspace, role } = await requireWorkspace();
  const today = new Date().toISOString().slice(0, 10);
  const [summary, recent, reviews] = await Promise.all([
    db.rpc("workspace_revenue", { w: workspace.id }),
    db
      .from("documents")
      .select("id,number,status,currency,total_minor,payload->>client")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(8),
    db.from("invoice_review_queue")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspace.id)
      .lte("review_on", today),
  ]);
  if (summary.error || recent.error || reviews.error)
    throw Error("Unable to load invoice activity.");
  const rows = (summary.data ?? []) as Summary[];
  const t = workspaceText(workspace.locale);
  return (
    <>
      <div className="ws-dashboard-heading">
        <h1>{t("Revenue dashboard")}</h1>
        {role !== "viewer" && (
          <div className="ws-row">
            <Link className="ws-action" href="/workspace/documents/new">
              {t("Create invoice")}
            </Link>
            <Link href="/workspace/documents/new?kind=quote">{t("Create quote")}</Link>
          </div>
        )}
      </div>
      {(reviews.count ?? 0) > 0 && (
        <Link href="/workspace/schedules" className="ws-reviews">
          <span>{t("Invoice schedules and reminders")}</span>
          <strong>{t("Review due")} · {new Intl.NumberFormat(workspace.locale).format(reviews.count ?? 0)}</strong>
        </Link>
      )}
      <section className="ws-revenue-grid" aria-label={t("Revenue by currency")}>
        {rows.length ? (
          rows.map((s) => (
            <div className="ws-revenue" key={s.currency}>
              <h2>{t("Revenue in {currency}", {currency: s.currency})}</h2>
              <p>{t("Received")}</p>
              <strong className="ws-stat">
                {money(BigInt(s.received), s.currency, workspace.locale)}
              </strong>
              <dl>
                <div>
                  <dt>{t("Outstanding")}</dt>
                  <dd>
                    {money(BigInt(s.outstanding), s.currency, workspace.locale)}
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
      <section className="ws-panel">
        <h2>{t("Recent documents")}</h2>
        {recent.data.length ? (
          <ul className="ws-ledger">
            {recent.data.map((d) => (
              <li key={d.id}>
                <Link href={"/workspace/documents/" + d.id}><bdi>{d.number}</bdi><small dir="auto">{d.client}</small></Link>
                <span className="ws-status" data-settled={d.status === "paid"}>{recordLabel(d.status, workspace.locale)}</span>
                <strong><bdi>{money(BigInt(d.total_minor), d.currency, workspace.locale)}</bdi></strong>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("No documents issued.")}</p>
        )}
        <Link href="/workspace/documents">{t("View documents")}</Link>
      </section>
    </>
  );
}
