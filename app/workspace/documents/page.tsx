import Link from "next/link";
import { SavedDrafts } from "./saved-drafts";
import { requireWorkspace } from "@/lib/db/server";
import { money, type Currency } from "@/lib/documents/model";
import "@/lib/documents/document.css";
export const metadata = { title: "Documents" };

export default async function Documents({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; error?: string; saved?: string }>;
}) {
  const { db, workspace, role } = await requireWorkspace();
  const page = Math.max(
    1,
    Math.min(99999, Number.parseInt((await searchParams).page || "1", 10) || 1),
  );
  const { data, error, count } = await db
    .from("documents")
    .select(
      "id,number,kind,status,total_minor,currency,payload->>client,issued_on,due_on",
      { count: "exact" },
    )
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 30, page * 30 - 1);
  if (error) throw Error("Unable to load documents.");
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="doc-shell">
      <Link href="/workspace">← Dashboard</Link>
      <h1>Documents</h1>
      <Link href="/workspace/schedules">Invoice schedules and reminders</Link>
      {(await searchParams).error === "draft" && (
        <p role="alert">
          The draft changed. Check the current version before discarding it.
        </p>
      )}
      {(await searchParams).saved === "1" && <p role="status">Draft saved.</p>}
      {role !== "viewer" && (
        <div className="doc-actions">
          <Link className="doc-link-btn" href="/workspace/documents/new">
            Create invoice
          </Link>
          <Link href="/workspace/documents/new?kind=quote">Create quote</Link>
        </div>
      )}
      <SavedDrafts />
      {!data.length ? (
        <p>No documents on this page.</p>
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
                · {d.status}
                {d.kind === "invoice" && d.status !== "paid" && (
                  <>
                    {" "}
                    · {d.due_on < today ? "Overdue since" : "Due"} {d.due_on}
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
      <nav>
        {page > 1 && <Link href={"?page=" + (page - 1)}>Previous</Link>}
        {page * 30 < (count || 0) && (
          <Link href={"?page=" + (page + 1)}>Next</Link>
        )}
      </nav>
    </div>
  );
}
