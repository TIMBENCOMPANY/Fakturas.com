import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";
import { discardDraft } from "./draft-actions";

export async function SavedDrafts() {
  const { db, workspace, role } = await requireWorkspace();
  if (role === "viewer") return null;
  const { data, error } = await db
    .from("document_drafts")
    .select("id,revision,payload->>client,payload->>kind")
    .eq("workspace_id", workspace.id)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw Error("Unable to load saved drafts.");
  if (!data.length) return null;
  return (
    <section aria-label="Saved drafts">
      <h2>Saved drafts</h2>
      <ul className="doc-links">
        {data.map((d) => (
          <li key={d.id}>
            <Link href={"/workspace/documents/new?draft=" + d.id}>
              {d.client || "Unnamed client"} · {d.kind} draft
            </Link>
            <details>
              <summary>Discard draft</summary>
              <form action={discardDraft.bind(null, d.id, d.revision)}>
                <label>
                  <input type="checkbox" name="confirm" value="yes" required />{" "}
                  Permanently discard this draft
                </label>
                <button type="submit">Confirm discard</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
