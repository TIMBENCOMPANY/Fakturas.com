"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/db/server";

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export async function scheduleAction(form: FormData) {
  const { db, workspace, role } = await requireWorkspace();
  const id = String(form.get("source") ?? "");
  if (!uuid.test(id)) redirect("/workspace/schedules");
  const back = "/workspace/schedules/" + id;
  if (role !== "owner") redirect(back + "?result=owner");
  const revision = String(form.get("revision") ?? "");
  if (!/^\d{1,9}$/.test(revision)) redirect(back + "?result=invalid");
  const scope = {
    w: workspace.id,
    source: id,
    expected_revision: Number(revision),
  };
  const operation = String(form.get("action"));
  if (operation === "save") {
    const next = String(form.get("next_on") ?? "");
    const offset = String(form.get("reminder_days") ?? "");
    if (
      (next && !/^\d{4}-\d{2}-\d{2}$/.test(next)) ||
      (offset && (!/^\d{1,2}$/.test(offset) || Number(offset) > 90))
    )
      redirect(back + "?result=invalid");
    const { error } = await db.rpc("configure_invoice_schedule", {
      ...scope,
      next_issue: next || null,
      reminder_offset: offset ? Number(offset) : null,
    });
    if (error)
      redirect(
        back +
          "?result=" +
          (error.message.includes("Choose a date") ? "date" : "changed"),
      );
  } else if (operation === "issue") {
    const cycle = String(form.get("cycle") ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cycle)) redirect(back + "?result=invalid");
    const { data, error } = await db.rpc("issue_due_invoice", {
      ...scope,
      cycle,
    });
    if (error || !data)
      redirect(
        back +
          "?result=" +
          (error?.message.includes("Monthly document limit")
            ? "limit"
            : "changed"),
      );
    revalidatePath("/workspace", "layout");
    redirect("/workspace/documents/" + data);
  } else if (operation === "review") {
    const { error } = await db.rpc("review_payment_reminder", scope);
    if (error) redirect(back + "?result=changed");
  } else redirect(back + "?result=invalid");
  revalidatePath("/workspace/schedules", "layout");
  redirect(back + "?result=" + (operation === "save" ? "saved" : "reviewed"));
}
