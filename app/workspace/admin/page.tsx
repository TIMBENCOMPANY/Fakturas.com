import { workspaceText } from "@/lib/i18n/workspace";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/db/server";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Workspace administration")};
}

export default async function Administration() {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner") notFound();
  const month = new Date();
  month.setUTCDate(1);
  month.setUTCHours(0, 0, 0, 0);
  const [audit, usage, drafts, overview] = await Promise.all([db
    .from("audit_events")
    .select("id,entity,action,created_at")
    .eq("workspace_id", workspace.id)
    .order("id", { ascending: false })
    .limit(100),
    db.from("documents").select("id", {count: "exact", head: true}).eq("workspace_id", workspace.id).gte("created_at", month.toISOString()),
    db.from("document_drafts").select("id", {count: "exact", head: true}).eq("workspace_id", workspace.id),
    db.rpc("platform_overview"),
  ]);
  if (audit.error || usage.error || drafts.error || overview.error) throw Error("Unable to load platform overview.");
  const platform = overview.data as {
    workspaces: number;
    documents: number;
    plans: Record<string, number>;
  } | null;
  const t = workspaceText(workspace.locale);
  return (
    <>
      <h1>{t("Workspace administration")}</h1>
      <p>
        {workspace.name}
      </p>
      <section className="ws-panel">
        <h2>{t("Monthly usage")}</h2>
        <dl className="ws-usage">
          <div><dt>{t("Current plan")}</dt><dd>{workspace.plan}</dd></div>
          <div><dt>{t("Documents issued this month")}</dt><dd>{usage.count}</dd></div>
          <div><dt>{t("Saved drafts")}</dt><dd>{drafts.count}</dd></div>
        </dl>
      </section>
      {platform && (
        <section className="ws-panel">
          <h2>{t("Platform overview")}</h2>
          <p>
            {t("Workspaces")} · {platform.workspaces} / {t("Documents")} · {platform.documents}
          </p>
          {Object.entries(platform.plans).map(([plan, n]) => (
            <p key={plan}>
              {plan} · {n}
            </p>
          ))}
        </section>
      )}
      <section className="ws-panel">
        <h2>{t("Activity log")}</h2>
        <p>{t("Latest 100 changes in this workspace.")}</p>
        <ul className="ws-list">
          {audit.data.map((e) => (
            <li key={e.id}>
              <strong>
                {e.entity} · {e.action}
              </strong>
              <br />
              <time dateTime={e.created_at}>
                {new Intl.DateTimeFormat(workspace.locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "UTC",
                }).format(new Date(e.created_at))}{" "}
                UTC
              </time>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
