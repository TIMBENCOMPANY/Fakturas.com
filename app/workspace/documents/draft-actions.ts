"use server";
import { requireWorkspace } from "@/lib/db/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateDraft, type Draft } from "@/lib/documents/model";

export async function storeDraft(id: string, revision: number, draft: Draft) {
  const { db, workspace } = await requireWorkspace();
  const { error } = await db.rpc("save_document_draft", {
    w: workspace.id,
    draft_id: id,
    expected: revision,
    body: draft,
  });
  if (error)
    return {
      error: error.message.includes("limit")
        ? "This workspace has reached its draft limit."
        : "Could not save. Reopen the draft to check for newer changes.",
    };
  revalidatePath("/workspace/documents");
  return {};
}

export async function issueDraft(id: string, revision: number, draft: Draft) {
  const { db, workspace } = await requireWorkspace();
  try {
    validateDraft(draft);
  } catch {
    return { error: "Check your document fields before issuing." };
  }
  const { data, error } = await db.rpc("issue_saved_draft", {
    w: workspace.id,
    draft_id: id,
    expected: revision,
    body: draft,
  });
  if (error)
    return {
      error: error.message.includes("Monthly document limit")
        ? "Monthly document limit reached."
        : "Could not issue. Reopen the draft to check its latest revision.",
    };
  revalidatePath("/workspace/documents");
  revalidatePath("/workspace");
  return { id: String(data) };
}

export async function discardDraft(
  id: string,
  revision: number,
  form: FormData,
) {
  if (form.get("confirm") !== "yes")
    redirect("/workspace/documents?error=draft");
  const { db, workspace } = await requireWorkspace();
  const { error } = await db.rpc("discard_document_draft", {
    w: workspace.id,
    draft_id: id,
    expected: revision,
  });
  if (error) redirect("/workspace/documents?error=draft");
  revalidatePath("/workspace/documents");
  redirect("/workspace/documents");
}
