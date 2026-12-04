"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/db/server";
import { issuedPdf } from "@/lib/trust/issued-pdf";
import { archiveShareToken, encryptArchive } from "@/lib/trust/archive-privacy";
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
  const path = workspace.id + "/" + id + ".pdf";
  const verified = process.env.FAKTURAS_TRUST_ENABLED === "true";
  const { error } = await db.storage
    .from("fakturas-documents")
    .upload(path, verified ? encryptArchive(bytes,path) : bytes, {
      contentType: verified ? "application/octet-stream" : "application/pdf",
      cacheControl: "0",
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
  if (error) return { url: "", error: "Unable to create this link." };
  if (process.env.FAKTURAS_TRUST_ENABLED !== "true") return {url:data.signedUrl,error:""};
  const path = workspace.id + "/" + name;
  const archived = await db.storage.from("fakturas-documents").download(path,{cacheNonce:crypto.randomUUID()});
  if (!archived.data) return {url:"",error:"Unable to create this link."};
  const token = archiveShareToken(path,data.signedUrl,new Uint8Array(await archived.data.arrayBuffer()));
  return {url:"/share/"+token,error:""};
}
