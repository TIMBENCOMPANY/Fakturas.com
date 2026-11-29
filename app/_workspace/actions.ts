"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { currencies } from "@/lib/documents/model";
import { requireWorkspace } from "@/lib/db/server";
function field(
  form: FormData,
  key: string,
  maxLength: number,
  required = false,
) {
  const raw = form.get(key);
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value.length > maxLength || (required && !value)) throw Error("invalid");
  return value;
}
function email(form: FormData) {
  const value = field(form, "email", 254);
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    throw Error("invalid");
  return value;
}
function currency(form: FormData) {
  const code = field(form, "currency", 3, true);
  if (!Object.hasOwn(currencies, code)) throw Error("invalid");
  return code;
}
function tax(form: FormData) {
  const v = field(form, "vat", 6, true);
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(v) || Number(v) > 100)
    throw Error("invalid");
  return Math.round(Number(v) * 100);
}
export async function saveRecord(
  table: "clients" | "products",
  form: FormData,
) {
  if (table !== "clients" && table !== "products")
    throw Error("Unknown record type.");
  const { db, workspace, role } = await requireWorkspace();
  const path = "/workspace/" + table;
  if (role === "viewer") redirect(path + "?error=permission");
  try {
    const name = field(form, "name", 120, true);
    const id = field(form, "id", 36);
    let record: Record<string, string | number>;
    if (table === "clients") {
      record = {
        name,
        email: email(form),
        address: field(form, "address", 400),
      };
    } else {
      const code = currency(form),
        price = field(form, "unit_price", 18, true);
      if (
        !/^\d{1,9}(\.\d{1,3})?$/.test(price) ||
        (price.split(".")[1]?.length ?? 0) >
          currencies[code as keyof typeof currencies]
      )
        throw Error("Invalid amount.");
      record = { name, currency: code, unit_price: price, tax_bps: tax(form) };
    }
    const result = id
      ? await db
          .from(table)
          .update(record)
          .eq("workspace_id", workspace.id)
          .eq("id", id)
          .select("id")
          .single()
      : await db.from(table).insert({ ...record, workspace_id: workspace.id });
    if (result.error) throw Error("Record update failed.");
  } catch {
    redirect(path + "?error=save");
  }
  revalidatePath(path);
  redirect(path + "?saved=1");
}
export async function deleteRecord(
  table: "clients" | "products",
  form: FormData,
) {
  if (table !== "clients" && table !== "products")
    throw Error("Unknown record type.");
  const { db, workspace, role } = await requireWorkspace();
  const path = "/workspace/" + table;
  if (role === "viewer" || form.get("confirm") !== "yes")
    redirect(path + "?error=permission");
  const result = await db
    .from(table)
    .delete()
    .eq("workspace_id", workspace.id)
    .eq("id", String(form.get("id")))
    .select("id")
    .single();
  if (result.error) redirect(path + "?error=delete");
  revalidatePath(path);
  redirect(path + "?saved=1");
}
export async function saveSettings(form: FormData) {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner") redirect("/workspace/settings?error=permission");
  try {
    const country = field(form, "country", 2).toUpperCase(),
      locale = field(form, "locale", 2, true);
    if (
      (country && !/^[A-Z]{2}$/.test(country)) ||
      !["en", "fr", "es", "ar", "de"].includes(locale)
    )
      throw Error("Invalid settings.");
    const { error } = await db
      .from("workspaces")
      .update({
        name: field(form, "name", 120, true),
        email: email(form),
        address: field(form, "address", 400),
        country,
        locale,
        currency: currency(form),
        tax_bps: tax(form),
      })
      .eq("id", workspace.id)
      .select("id")
      .single();
    if (error) throw Error("Settings update failed.");
  } catch {
    redirect("/workspace/settings?error=save");
  }
  revalidatePath("/workspace", "layout");
  redirect("/workspace/settings?saved=1");
}
export async function switchWorkspace(form: FormData) {
  const { db, user } = await requireWorkspace();
  const id = String(form.get("workspace_id"));
  const { data } = await db
    .from("workspace_members")
    .select("workspace_id")
    .eq("workspace_id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) redirect("/workspace/settings?error=permission");
  (await cookies()).set("fakturas-workspace", id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  revalidatePath("/workspace", "layout");
  redirect("/workspace");
}
export async function deleteWorkspace(form: FormData) {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner" || form.get("confirm") !== workspace.name)
    redirect("/workspace/settings?error=confirmation");
  const { error } = await db
    .from("workspaces")
    .delete()
    .eq("id", workspace.id)
    .select("id")
    .single();
  if (error) redirect("/workspace/settings?error=delete");
  revalidatePath("/workspace", "layout");
  redirect("/workspace");
}
