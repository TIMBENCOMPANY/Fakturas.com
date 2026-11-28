import { redirect } from "next/navigation";
import { requireUser } from "@/lib/db/server";
import { signOut } from "../login/actions";
import "../workspace/workspace.css";
import { DeleteAccount } from "../login/delete-account";
export const metadata = {
  title: "Create a workspace | FAKTURAS",
  robots: { index: false, follow: false },
};
async function create(form: FormData) {
  "use server";
  const { db, user } = await requireUser();
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 120) redirect("/onboarding?error=name");
  const { error } = await db
    .from("workspaces")
    .insert({ owner_id: user.id, name, email: user.email ?? "" });
  if (error && error.code !== "23505") redirect("/onboarding?error=create");
  redirect("/workspace");
}
export default async function Onboarding({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { db, user } = await requireUser();
  const memberships = await db
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1);
  if (memberships.error) throw Error("Unable to load workspaces.");
  if (memberships.data.length) redirect("/workspace");
  return (
    <main className="ws ws-entry">
      <div className="ws-card">
        <span className="ws-brand">FAKTURAS</span>
        <h1>Create your workspace</h1>
        <p>Enter the business name you want to appear on invoices.</p>
        {(await searchParams).error && (
          <p role="alert">
            Could not complete the request. Check your entries and sign in again
            before deleting an account.
          </p>
        )}
        <form action={create}>
          <label>
            Business name
            <input
              name="name"
              required
              maxLength={120}
              autoComplete="organization"
            />
          </label>
          <button>Create workspace</button>
        </form>
        <form action={signOut}>
          <button className="ws-secondary">Sign out</button>
        </form>
        <DeleteAccount back="onboarding" />
      </div>
    </main>
  );
}
