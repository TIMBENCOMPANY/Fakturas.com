import { workspaceText, recordLabel } from "@/lib/i18n/workspace";
import { DeleteAccount } from "../../_login/delete-account";
import { requireWorkspace } from "@/lib/db/server";
import { saveSettings, deleteWorkspace, switchWorkspace } from "../actions";
import { CurrencyField, TaxField, Notice } from "../fields";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Business settings")};
}

export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { db, workspace: w, role } = await requireWorkspace();
  const { data: list, error } = await db
    .from("workspaces")
    .select("id,name")
    .order("name");
  if (error) throw Error("Could not load business list.");
  const t = workspaceText(w.locale);
  return (
    <>
      <h1>{t("Business settings")}</h1>
      <Notice locale={w.locale} {...await searchParams} />
      {list.length > 1 && (
        <form className="ws-panel" action={switchWorkspace}>
          <label>
            {t("Active workspace")}
            <select name="workspace_id" defaultValue={w.id}>
              {list.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <button>{t("Switch workspace")}</button>
        </form>
      )}
      <div className="ws-grid">
        <section className="ws-panel">
          <h2>{t("Business profile")}</h2>
          {role === "owner" ? (
            <form action={saveSettings}>
              <label>
                {t("Business name")}
                <input
                  name="name"
                  defaultValue={w.name}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                {t("Billing email")}
                <input
                  name="email"
                  type="email"
                  defaultValue={w.email}
                  maxLength={254}
                />
              </label>
              <label>
                {t("Registered address")}
                <textarea
                  name="address"
                  defaultValue={w.address}
                  maxLength={400}
                />
              </label>
              <label>
                {t("Tax country (two-letter code)")}
                <input
                  name="country"
                  pattern="[A-Za-z]{2}"
                  maxLength={2}
                  defaultValue={w.country}
                />
              </label>
              <CurrencyField locale={w.locale} value={w.currency} />
              <TaxField locale={w.locale} value={w.tax_bps} />
              <label>
                {t("Formatting language")}
                <select name="locale" defaultValue={w.locale}>
                  {Object.entries({
                    en: "English",
                    fr: "Français",
                    es: "Español",
                    ar: "العربية",
                    de: "Deutsch",
                  }).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button>{t("Save business profile")}</button>
            </form>
          ) : (
            <p>
              {w.name}
              <br />
              {w.address}
              <br />
              {w.email}
            </p>
          )}
        </section>
        <section className="ws-panel">
          <h2>{t("Workspace data")}</h2>
          <p>
            {t("Current plan")} · {w.plan}
            <br />
            {t("Your role")} · {recordLabel(role, w.locale)}
          </p>
          {role === "owner" && (
            <>
              <a href="/workspace/export" download className="ws-action">
                {t("Download JSON export")}
              </a>
              <hr />
              <details>
                <summary>{t("Delete workspace")}</summary>
                <p>
                  {t("This permanently removes the workspace, documents, contacts, catalog and audit history for every member. Export your records and remove all private PDF archives first.")}
                </p>
                <form action={deleteWorkspace}>
                  <label>
                    {t("Enter “{name}” to confirm", {name: w.name})}
                    <input name="confirm" required maxLength={120} />
                  </label>
                  <button className="ws-danger">
                    {t("Permanently delete workspace")}
                  </button>
                </form>
              </details>
            </>
          )}
          <hr />
          <DeleteAccount back="settings" locale={w.locale} />
        </section>
      </div>
    </>
  );
}
