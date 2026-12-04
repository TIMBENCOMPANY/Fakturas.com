"use server";
import { requireWorkspace } from "@/lib/db/server";
import { validateDraft, type Draft } from "@/lib/documents/model";
import { revalidatePath } from "next/cache";
export async function issueDocument(d: Draft, request: string) {
  const { db, workspace } = await requireWorkspace();
  try {
    validateDraft(d);
  } catch {
    return { error: "Check your document details." };
  }
  const { data, error } = await db.rpc("issue_document", {
    p_workspace: workspace.id,
    p_request: request,
    p_doc: d,
  });
  if (error)
    return {
      error: error.message.includes("Monthly document limit")
        ? "Your workspace has reached its monthly document limit."
        : "Could not issue this document. Check your permissions and try again.",
    };
  revalidatePath("/workspace");
  return { id: String(data) };
}
export async function updateStatus(id: string, status: "paid" | "accepted") {
  const { db, workspace } = await requireWorkspace();
  if (!["paid", "accepted"].includes(status))
    return { error: "Invalid status." };
  const { error } = await db.rpc("set_document_status", {
    p_workspace: workspace.id,
    p_id: id,
    p_status: status,
  });
  if (error) return { error: "Unable to change document status." };
  revalidatePath("/workspace");
  revalidatePath("/workspace/documents/" + id);
  return {};
}
export async function shareDocument(id: string, revoke: boolean) {
  const { db, workspace } = await requireWorkspace();
  const { data, error } = await db.rpc("change_document_share", {
    p_workspace: workspace.id,
    p_id: id,
    p_revoke: revoke,
  });
  return error
    ? { error: "Unable to change the sharing link." }
    : { path: data ? "/share/" + data : undefined };
}
export async function emailDocument(id: string) {
  const { db, workspace, role } = await requireWorkspace();
  if (role === "viewer") return { error: "Editing permission is required." };
  if (
    process.env.RESEND_ENABLED !== "true" ||
    !process.env.RESEND_FROM ||
    !process.env.RESEND_API_KEY
  )
    return { error: "Email delivery is disabled for this environment." };
  const { data: d } = await db
    .from("documents")
    .select("number,payload")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .single();
  if (!d || !d.payload.email) return { error: "A client email is required." };
  const { error: reserve } = await db.rpc("begin_document_delivery", {
    p_workspace: workspace.id,
    p_id: id,
  });
  if (reserve)
    return {
      error: reserve.message.includes("manual reconciliation")
        ? "Check the provider delivery history before retrying this delivery."
        : "This document is unavailable for delivery.",
    };
  try {
    const { issuedPdf } = await import("@/lib/trust/issued-pdf");
    const pdf = await issuedPdf(db,workspace.id,id,d);
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "fakturas-" + id,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM,
        to: [d.payload.email],
        subject: d.number + " from " + d.payload.seller,
        text: "Attached is your " + d.payload.kind + " " + d.number + ".",
        attachments: [
          {
            filename: d.number + ".pdf",
            content: Buffer.from(pdf).toString("base64"),
          },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!result.ok)
      return { error: "The email provider could not accept this delivery." };
    const receipt = await result.json();
    if (typeof receipt?.id !== "string" || !receipt.id.trim())
      return { error: "No email receipt was returned. Retry the same delivery." };
  } catch {
    return {
      error:
        "Delivery could not be confirmed. Retry to check the same request.",
    };
  }
  const { error } = await db.rpc("set_document_status", {
    p_workspace: workspace.id,
    p_id: id,
    p_status: "sent",
  });
  revalidatePath("/workspace/documents/" + id);
  return error
    ? { error: "Email accepted. Check the document status before retrying." }
    : {};
}
