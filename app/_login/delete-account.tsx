import { cookies } from "next/headers";
import { entryLocale, entryText } from "@/lib/i18n/entry";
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
export function DeleteAccount({ back, locale }: { back: "onboarding" | "settings"; locale?: string }) {
  const t = entryText(entryLocale(locale));
  return (
    <details>
      <summary>{t("erase")}</summary>
      <p>
        {t("eraseIntro")}
      </p>
      <form action={erase}>
        <input type="hidden" name="back" value={back} />
        <label>
          {t("confirmEmail")}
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
            {t("confirmErase")}
          </span>
        </label>
        <button className="ws-danger">{t("erase")}</button>
      </form>
    </details>
  );
}
