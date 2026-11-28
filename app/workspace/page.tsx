import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";
type Summary = {
  currency: string;
  invoice_count: number;
  received: string;
  outstanding: string;
};
function money(value: string, currency: string, locale: string) {
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2,
    unit = 10n ** BigInt(digits);
  const minor = BigInt(value);
  const cents = new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumIntegerDigits: Math.max(1, digits),
  }).format(minor % unit);
  return format
    .formatToParts(minor / unit)
    .map((p) => (p.type === "fraction" ? cents : p.value))
    .join("");
}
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
      <h1>Revenue dashboard</h1>
      {role !== "viewer" && (
        <div className="ws-row">
          <Link className="ws-action" href="/workspace/documents/new">
            Create invoice
          </Link>
          <Link href="/workspace/documents/new?kind=quote">Create quote</Link>
        </div>
      )}
      <section className="ws-grid">
        {rows.length ? (
          rows.map((s) => (
            <div className="ws-panel" key={s.currency}>
              <h2>{s.currency} revenue</h2>
              <p>Paid invoices</p>
              <strong className="ws-stat">
                {money(s.received, s.currency, workspace.locale)}
              </strong>
              <p>
                Outstanding ·{" "}
                {money(s.outstanding, s.currency, workspace.locale)}
                <br />
                {s.invoice_count} invoices
              </p>
            </div>
          ))
        ) : (
          <div className="ws-panel">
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
                {money(String(d.total_minor), d.currency, workspace.locale)}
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
