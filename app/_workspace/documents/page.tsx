import { workspaceText, recordLabel } from "@/lib/i18n/workspace";
import Link from "next/link";
import { SavedDrafts } from "./saved-drafts";
import { requireWorkspace } from "@/lib/db/server";
import { money, type Currency } from "@/lib/documents/model";
import "@/lib/documents/document.css";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Documents")};
}

export default async function Documents({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; error?: string; saved?: string; status?: string }>;
}) {
  const { db, workspace, role } = await requireWorkspace();
  const page = Math.max(
    1,
    Math.min(99999, Number.parseInt((await searchParams).page || "1", 10) || 1),
  );
  const statuses = ["issued", "sent", "paid", "accepted"];
  const requested = (await searchParams).status ?? "";
  const status = statuses.includes(requested) ? requested : "";
  let query = db
    .from("documents")
    .select(
      "id,number,kind,status,total_minor,currency,payload->>client,issued_on,due_on",
      { count: "exact" },
    )
    .eq("workspace_id", workspace.id);
  if (status) query = query.eq("status", status);
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 30, page * 30 - 1);
  if (error) throw Error("Unable to load documents.");
  const today = new Date().toISOString().slice(0, 10);
  const t = workspaceText(workspace.locale);
  return (
    <div className="doc-shell">
      <Link href="/workspace">{t("← Dashboard")}</Link>
      <h1>{t("Documents")}</h1>
      <Link href="/workspace/schedules">{t("Invoice schedules and reminders")}</Link>
      {(await searchParams).error === "draft" && (
        <p role="alert">
          {t("The draft changed. Check the current version before discarding it.")}
        </p>
      )}
      {(await searchParams).saved === "1" && <p role="status">{t("Draft saved.")}</p>}
      {role !== "viewer" && (
        <div className="doc-actions">
          <Link className="doc-link-btn" href="/workspace/documents/new">
            {t("Create invoice")}
          </Link>
          <Link href="/workspace/documents/new?kind=quote">{t("Create quote")}</Link>
        </div>
      )}
      {!status && <SavedDrafts />}
      <form className="ws-filter" method="get">
        <label htmlFor="document-status">{t("Status")}</label>
          <select id="document-status" name="status" defaultValue={status}>
            <option value="">{t("All statuses")}</option>
            {statuses.map((s) => <option key={s} value={s}>{recordLabel(s, workspace.locale)}</option>)}
          </select>
        <button className="ws-secondary">{t("Apply filter")}</button>
      </form>
      {!data.length ? (
        <p>{t("No documents on this page.")}</p>
      ) : (
        <ul className="doc-links">
          {data.map((d) => (
            <li key={d.id}>
              <Link href={"/workspace/documents/" + d.id}>
                {d.number} · {d.client}
              </Link>
              <p>
                {d.issued_on} ·{" "}
                {money(
                  BigInt(d.total_minor),
                  d.currency as Currency,
                  workspace.locale,
                )}{" "}
                · {recordLabel(d.status, workspace.locale)}
                {d.kind === "invoice" && d.status !== "paid" && (
                  <>
                    {" "}
                    · {d.due_on < today ? t("Overdue since") : t("Due")} {d.due_on}
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
      <nav>
        {page > 1 && <Link href={"?page=" + (page - 1) + "&status=" + status}>{t("Previous")}</Link>}
        {page * 30 < (count || 0) && (
          <Link href={"?page=" + (page + 1) + "&status=" + status}>{t("Next")}</Link>
        )}
      </nav>
    </div>
  );
}
