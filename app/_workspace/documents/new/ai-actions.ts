"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/db/server";
import { aiConfigured, suggestItems } from "@/lib/documents/ai";
import { currencies, type Currency } from "@/lib/documents/model";

export async function toggleAiDrafts(form: FormData) {
  const { workspace, db, role } = await requireWorkspace();
  if (!aiConfigured() || role !== "owner")
    throw Error("Owner access required.");
  const { error } = await db
    .from("workspaces")
    .update({ ai_drafts_enabled: form.get("enabled") === "true" })
    .eq("id", workspace.id);
  if (error) throw Error("Could not save the AI drafting preference.");
  revalidatePath("/workspace/documents/new");
}
export async function generateSuggestions(prompt: string, currency: Currency) {
  const { workspace, db, role } = await requireWorkspace();
  if (!aiConfigured() || role === "viewer")
    return { error: "AI drafting is unavailable." };
  if (
    typeof prompt !== "string" ||
    !prompt.trim() ||
    prompt.length > 2000 ||
    !Object.hasOwn(currencies, currency)
  )
    return { error: "Enter up to 2,000 characters of work description." };
  const { error } = await db.rpc("reserve_ai_suggestion", {
    p_workspace: workspace.id,
  });
  if (error)
    return {
      error: error.message.includes("allowance")
        ? "Daily drafting allowance reached. Try again after midnight UTC."
        : "AI drafting is unavailable for this workspace.",
    };
  try {
    return { items: await suggestItems(prompt.trim(), currency) };
  } catch {
    return {
      error:
        "No usable suggestions were returned. You can still enter line items manually.",
    };
  }
}
