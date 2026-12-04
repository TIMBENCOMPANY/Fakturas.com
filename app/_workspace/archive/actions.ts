"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/db/server";
import { issuedPdf } from "@/lib/trust/issued-pdf";
export async function archivePdf(form: FormData) {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner") redirect("/workspace/archive?error=permission");
  const id = String(form.get("id"));
  const { data } = await db
    .from("documents")
    .select("number,payload")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) redirect("/workspace/archive?error=document");
  const bytes = await issuedPdf(db,workspace.id,id,data);
  const { error } = await db.storage
    .from("fakturas-documents")
    .upload(workspace.id + "/" + id + ".pdf", bytes, {
      contentType: "application/pdf",
      upsert: false,
    });
  if (error) redirect("/workspace/archive?error=save");
  revalidatePath("/workspace/archive");
  redirect("/workspace/archive?saved=1");
}
export async function removeArchive(form: FormData) {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner" || form.get("confirm") !== "yes")
    redirect("/workspace/archive?error=permission");
  const name = String(form.get("name"));
  if (!/^[0-9a-f-]{36}\.pdf$/.test(name))
    redirect("/workspace/archive?error=document");
  const { error } = await db.storage
    .from("fakturas-documents")
    .remove([workspace.id + "/" + name]);
  if (error) redirect("/workspace/archive?error=delete");
  revalidatePath("/workspace/archive");
  redirect("/workspace/archive?saved=1");
}

export async function makeArchiveLink(
  _previous: { url: string; error: string },
  form: FormData,
) {
  const { db, workspace, role } = await requireWorkspace();
  const name = String(form.get("name"));
  if (role !== "owner" || !/^[0-9a-f-]{36}\.pdf$/.test(name))
    return { url: "", error: "Owner access is required." };
  const { data, error } = await db.storage
    .from("fakturas-documents")
    .createSignedUrl(workspace.id + "/" + name, 600, { download: true });
  return error
    ? { url: "", error: "Unable to create this link." }
    : { url: data.signedUrl, error: "" };
}
