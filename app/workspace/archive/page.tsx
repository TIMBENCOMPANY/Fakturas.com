import Link from "next/link";
import { ArchiveShare } from "./share";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/db/server";
import { archivePdf, removeArchive } from "./actions";
export const metadata = { title: "Private PDF archive" };

export default async function Archives({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    error?: string;
    saved?: string;
    id?: string;
  }>;
}) {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner") notFound();
  const q = await searchParams,
    page = Math.max(1, Math.min(100000, parseInt(q.page ?? "1") || 1));
  const { data: files, error } = await db.storage
    .from("fakturas-documents")
    .list(workspace.id, {
      limit: 26,
      offset: (page - 1) * 25,
      sortBy: { column: "name", order: "asc" },
    });
  const names = (files ?? [])
    .slice(0, 25)
    .map((f) => f.name)
    .filter((n) => /^[0-9a-f-]{36}\.pdf$/.test(n));
  const docs = names.length
    ? await db
        .from("documents")
        .select("id,number")
        .eq("workspace_id", workspace.id)
        .in(
          "id",
          names.map((n) => n.slice(0, -4)),
        )
    : { data: [], error: null };
  if (docs.error) throw Error("Unable to read document titles.");
  return (
    <>
      <h1>Private PDF archive</h1>
      <p>
        Keep a PDF copy of an issued document. To archive a document, open its
        detail page.
      </p>
      {error && (
        <p role="alert">
          Document storage is unavailable. Check the private bucket
          configuration.
        </p>
      )}
      {q.error && (
        <p role="alert">
          Could not complete the archive action. Check whether the file already
          exists.
        </p>
      )}
      {q.saved && <p role="status">Archive updated.</p>}
      {q.id && (
        <form className="ws-panel" action={archivePdf}>
          <input name="id" type="hidden" value={q.id} />
          <button>Save PDF to private archive</button>
        </form>
      )}
      {!names.length && !error && <p>No archived PDFs on this page.</p>}
      {names.map((n) => (
        <div key={n} className="ws-panel">
          <a href={"/workspace/archive/" + n}>
            Download{" "}
            {docs.data?.find((d) => d.id === n.slice(0, -4))?.number ??
              "archived PDF"}
          </a>
          <ArchiveShare name={n} />
          <details>
            <summary>Remove archived copy</summary>
            <form action={removeArchive}>
              <input name="name" type="hidden" value={n} />
              <label>
                <span>
                  <input
                    style={{ width: "auto" }}
                    required
                    type="checkbox"
                    name="confirm"
                    value="yes"
                  />{" "}
                  Confirm removal of this PDF copy
                </span>
              </label>
              <button className="ws-danger">Remove PDF</button>
            </form>
          </details>
        </div>
      ))}
      <div className="ws-row">
        {page > 1 && <Link href={`?page=${page - 1}`}>Previous page</Link>}
        {(files?.length ?? 0) > 25 && (
          <Link href={`?page=${page + 1}`}>Next page</Link>
        )}
      </div>
    </>
  );
}
