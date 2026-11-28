import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/db/server";
async function erase(form: FormData) {
  "use server";
  const { db, user } = await requireUser();
  const back =
    form.get("back") === "onboarding" ? "/onboarding" : "/workspace/settings";
  const confirm = String(form.get("confirmation") ?? "").trim();
  if (
    form.get("ack") !== "yes" ||
    confirm.toLowerCase() !== user.email?.toLowerCase()
  )
    redirect(back + "?error=account");
  const { error } = await db.rpc("erase_account", { confirmation: confirm });
  if (error) redirect(back + "?error=account");
  // Deleting the identity invalidates server-side refresh. Clear SSR session cookies too.
  const jar = await cookies();
  const storageKey =
    "sb-" +
    new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0] +
    "-auth-token";
  for (const cookie of jar.getAll())
    if (cookie.name === storageKey || cookie.name.startsWith(storageKey + "."))
      jar.delete(cookie.name);
  redirect("/login");
}
export function DeleteAccount({ back }: { back: "onboarding" | "settings" }) {
  return (
    <details>
      <summary>Delete my account</summary>
      <p>
        Delete any workspaces you own first. Sign in again if your last sign-in
        was more than 15 minutes ago. This removes your identity and
        memberships.
      </p>
      <form action={erase}>
        <input type="hidden" name="back" value={back} />
        <label>
          Confirm your account email
          <input type="email" required name="confirmation" maxLength={254} />
        </label>
        <label>
          <span>
            <input
              style={{ width: "auto" }}
              type="checkbox"
              required
              name="ack"
              value="yes"
            />{" "}
            Permanently erase my account
          </span>
        </label>
        <button className="ws-danger">Delete my account</button>
      </form>
    </details>
  );
}
