import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { BrandMark } from "@/lib/documents/brand";
import { entryLocale, entryText, languageNames } from "@/lib/i18n/entry";
import { requireUser } from "@/lib/db/server";
import { signOut } from "../_login/actions";
import "../_workspace/workspace.css";
import { DeleteAccount } from "../_login/delete-account";
export async function generateMetadata() {
  const locale = entryLocale((await cookies()).get("fakturas-locale")?.value);
  return { title: entryText(locale)("createTitle"), robots: { index: false, follow: false } };
}
async function create(form: FormData) {
  "use server";
  const { db, user } = await requireUser();
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 120) redirect("/onboarding?error=name");
  const { error } = await db
    .from("workspaces")
    .insert({ owner_id: user.id, name, email: user.email ?? "", locale: entryLocale(form.get("locale")) });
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
  const locale = entryLocale((await cookies()).get("fakturas-locale")?.value);
  const t = entryText(locale);
  return (
    <main className="ws ws-entry" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="ws-card">
        <span className="ws-brand"><BrandMark /> FAKTURAS</span>
        <h1>{t("createTitle")}</h1>
        <p>{t("createIntro")}</p>
        {(await searchParams).error && (
          <p role="alert">
            {t("retry")}
          </p>
        )}
        <form action={create}>
          <label>
            {t("business")}
            <input
              name="name"
              required
              maxLength={120}
              autoComplete="organization"
            />
          </label>
          <label>{t("language")}
            <select name="locale" defaultValue={locale}>
              {Object.entries(languageNames).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
            </select>
          </label>
          <button>{t("create")}</button>
        </form>
        <form action={signOut}>
          <button className="ws-secondary">{t("signOut")}</button>
        </form>
        <DeleteAccount back="onboarding" locale={locale} />
      </div>
    </main>
  );
}
