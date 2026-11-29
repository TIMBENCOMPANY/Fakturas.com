import { workspaceText } from "@/lib/i18n/workspace";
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
  const t = workspaceText(workspace.locale);
  return (
    <section aria-label={t("Saved drafts")}>
      <h2>{t("Saved drafts")}</h2>
      <ul className="doc-links">
        {data.map((d) => (
          <li key={d.id}>
            <Link href={"/workspace/documents/new?draft=" + d.id}>
              {d.client || t("Unnamed client")} · {d.kind === "quote" ? t("Quote draft") : t("Invoice draft")}
            </Link>
            <details>
              <summary>{t("Discard draft")}</summary>
              <form action={discardDraft.bind(null, d.id, d.revision)}>
                <label>
                  <input type="checkbox" name="confirm" value="yes" required />{" "}
                  {t("Permanently discard this draft")}
                </label>
                <button type="submit">{t("Confirm discard")}</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
