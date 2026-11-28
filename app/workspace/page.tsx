import { money, type Currency } from "@/lib/documents/model";
import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";
type Summary = {
  currency: Currency;
  invoice_count: number;
  received: string;
  outstanding: string;
};
export const metadata = { title: "Revenue dashboard" };

export default async function Dashboard() {
  const { db, workspace, role } = await requireWorkspace();
  const [summary, recent] = await Promise.all([
    db.rpc("workspace_revenue", { w: workspace.id }),
    db
      .from("documents")
      .select("id,number,status,currency,total_minor")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  if (summary.error || recent.error)
    throw Error("Unable to load invoice activity.");
  const rows = (summary.data ?? []) as Summary[];
  return (
    <>
      <div className="ws-dashboard-heading">
        <h1>Revenue dashboard</h1>
        {role !== "viewer" && (
          <div className="ws-row">
            <Link className="ws-action" href="/workspace/documents/new">
              Create invoice
            </Link>
            <Link href="/workspace/documents/new?kind=quote">Create quote</Link>
          </div>
        )}
      </div>
      <section className="ws-revenue-grid" aria-label="Revenue by currency">
        {rows.length ? (
          rows.map((s) => (
            <div className="ws-revenue" key={s.currency}>
              <h2>{s.currency} revenue</h2>
              <p>Received</p>
              <strong className="ws-stat">
                {money(BigInt(s.received), s.currency, workspace.locale)}
              </strong>
              <dl>
                <div>
                  <dt>Outstanding</dt>
                  <dd>
                    {money(BigInt(s.outstanding), s.currency, workspace.locale)}
                  </dd>
                </div>
                <div>
                  <dt>Invoices issued</dt>
                  <dd>{s.invoice_count}</dd>
                </div>
              </dl>
            </div>
          ))
        ) : (
          <div className="ws-revenue">
            <h2>No invoices yet</h2>
            <p>
              Your paid and outstanding balances will appear here, grouped by
              currency.
            </p>
          </div>
        )}
      </section>
      <section className="ws-panel">
        <h2>Recent documents</h2>
        {recent.data.length ? (
          <ul className="ws-list">
            {recent.data.map((d) => (
              <li key={d.id}>
                <Link href={"/workspace/documents/" + d.id}>{d.number}</Link> ·{" "}
                {d.status} ·{" "}
                {money(BigInt(d.total_minor), d.currency, workspace.locale)}
              </li>
            ))}
          </ul>
        ) : (
          <p>No documents issued.</p>
        )}
        <Link href="/workspace/documents">View documents</Link>
      </section>
    </>
  );
}
