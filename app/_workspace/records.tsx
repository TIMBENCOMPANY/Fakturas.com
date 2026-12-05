import { workspaceText } from "@/lib/i18n/workspace";
import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";
import { CurrencyField, TaxField, Notice } from "./fields";
import { deleteRecord, saveRecord } from "./actions";
type Table = "clients" | "products";
type Entry = {
  id: string;
  name: string;
  email?: string;
  address?: string;
  currency?: string;
  unit_price?: number;
  tax_bps?: number;
};
export type Query = { error?: string; saved?: string; page?: string };
function Form({
  locale,
  table,
  record,
  currency,
  tax,
}: {
  table: Table;
  locale: string;
  record?: Entry;
  currency: string;
  tax: number;
}) {
  const t = workspaceText(locale);
  return (
    <form action={saveRecord.bind(null, table)}>
      {record && <input name="id" type="hidden" value={record.id} />}
      <label>
        {table === "clients"
          ? t("Client or company name")
          : t("Product or service name")}
        <input
          name="name"
          required
          maxLength={120}
          defaultValue={record?.name}
        />
      </label>
      {table === "clients" ? (
        <>
          <label>
            {t("Email")}
            <input
              name="email"
              type="email"
              maxLength={254}
              defaultValue={record?.email}
            />
          </label>
          <label>
            {t("Billing address")}
            <textarea
              name="address"
              maxLength={400}
              defaultValue={record?.address}
            />
          </label>
        </>
      ) : (
        <>
          <label>
            {t("Unit price")}
            <input
              name="unit_price"
              type="number"
              min="0"
              step="any"
              required
              defaultValue={record?.unit_price}
            />
          </label>
          <CurrencyField locale={locale} value={record?.currency ?? currency} />
          <TaxField locale={locale} value={record?.tax_bps ?? tax} />
        </>
      )}
      <button>
        {record
          ? t("Save changes")
          : table === "clients"
            ? t("Add client")
            : t("Add item")}
      </button>
    </form>
  );
}
export default async function Records({
  table,
  params,
}: {
  table: Table;
  params: Query;
}) {
  const { db, workspace, role } = await requireWorkspace(),
    canEdit = role !== "viewer";
  const page = Math.max(
    1,
    Math.min(100000, parseInt(params.page ?? "1", 10) || 1),
  );
  const { data, error, count } = await db
    .from(table)
    .select("*", { count: "exact" })
    .eq("workspace_id", workspace.id)
    .order("name")
    .order("id")
    .range((page - 1) * 25, page * 25 - 1);
  if (error) throw Error("Unable to load the directory.");
  const t = workspaceText(workspace.locale);
  return (
    <>
      <h1>{table === "clients" ? t("Clients") : t("Products & services")}</h1>
      <Notice locale={workspace.locale} {...params} />
      <div className="ws-grid">
        <section className="ws-panel">
          <h2>
            {table === "clients" ? t("Client directory") : t("Catalog")} · {count}
          </h2>
          {!data?.length && <p>{t("No entries on this page.")}</p>}
          {(data as Entry[]).map((row) => (
            <article key={row.id}>
              <hr />
              <h3>{row.name}</h3>
              <p>
                {table === "clients"
                  ? row.email
                  : row.currency && row.unit_price != null && (
                    <bdi>{new Intl.NumberFormat(workspace.locale, { style: "currency", currency: row.currency }).format(row.unit_price)}</bdi>
                  )}
              </p>
              {canEdit && (
                <>
                  <details>
                    <summary>{t("Edit")} {row.name}</summary>
                    <Form locale={workspace.locale}
                      table={table}
                      record={row}
                      currency={workspace.currency}
                      tax={workspace.tax_bps}
                    />
                  </details>
                  <details>
                    <summary>{t("Delete")} {row.name}</summary>
                    <form action={deleteRecord.bind(null, table)}>
                      <input type="hidden" name="id" value={row.id} />
                      <label>
                        <span>
                          <input
                            style={{ width: "auto" }}
                            type="checkbox"
                            required
                            name="confirm"
                            value="yes"
                          />{" "}
                          {t("Permanently delete this entry")}
                        </span>
                      </label>
                      <button className="ws-danger">{t("Delete entry")}</button>
                    </form>
                  </details>
                </>
              )}
            </article>
          ))}
          <div className="ws-row">
            {page > 1 && <Link href={`?page=${page - 1}`}>{t("Previous page")}</Link>}
            {page * 25 < (count ?? 0) && (
              <Link href={`?page=${page + 1}`}>{t("Next page")}</Link>
            )}
          </div>
        </section>
        {canEdit && (
          <section className="ws-panel">
            <h2>{table === "clients" ? t("New client") : t("New catalog item")}</h2>
            <Form locale={workspace.locale}
              table={table}
              currency={workspace.currency}
              tax={workspace.tax_bps}
            />
          </section>
        )}
      </div>
    </>
  );
}
