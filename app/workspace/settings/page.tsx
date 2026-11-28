import { DeleteAccount } from "../../login/delete-account";
import { requireWorkspace } from "@/lib/db/server";
import { saveSettings, deleteWorkspace, switchWorkspace } from "../actions";
import { CurrencyField, TaxField, Notice } from "../fields";
export const metadata = { title: "Business settings" };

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
  return (
    <>
      <h1>Business settings</h1>
      <Notice {...await searchParams} />
      {list.length > 1 && (
        <form className="ws-panel" action={switchWorkspace}>
          <label>
            Active workspace
            <select name="workspace_id" defaultValue={w.id}>
              {list.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <button>Switch workspace</button>
        </form>
      )}
      <div className="ws-grid">
        <section className="ws-panel">
          <h2>Business profile</h2>
          {role === "owner" ? (
            <form action={saveSettings}>
              <label>
                Business name
                <input
                  name="name"
                  defaultValue={w.name}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Billing email
                <input
                  name="email"
                  type="email"
                  defaultValue={w.email}
                  maxLength={254}
                />
              </label>
              <label>
                Registered address
                <textarea
                  name="address"
                  defaultValue={w.address}
                  maxLength={400}
                />
              </label>
              <label>
                Tax country (two-letter code)
                <input
                  name="country"
                  pattern="[A-Za-z]{2}"
                  maxLength={2}
                  defaultValue={w.country}
                />
              </label>
              <CurrencyField value={w.currency} />
              <TaxField value={w.tax_bps} />
              <label>
                Formatting language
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
              <button>Save business profile</button>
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
          <h2>Workspace data</h2>
          <p>
            Current plan · {w.plan}
            <br />
            Your role · {role}
          </p>
          {role === "owner" && (
            <>
              <a href="/workspace/export" className="ws-action">
                Download JSON export
              </a>
              <hr />
              <details>
                <summary>Delete workspace</summary>
                <p>
                  This permanently removes the workspace, documents, contacts,
                  catalog and audit history for every member. Export your
                  records and remove all private PDF archives first.
                </p>
                <form action={deleteWorkspace}>
                  <label>
                    Enter “{w.name}” to confirm
                    <input name="confirm" required maxLength={120} />
                  </label>
                  <button className="ws-danger">
                    Permanently delete workspace
                  </button>
                </form>
              </details>
            </>
          )}
          <hr />
          <DeleteAccount back="settings" />
        </section>
      </div>
    </>
  );
}
