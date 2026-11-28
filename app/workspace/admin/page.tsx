import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/db/server";
export const metadata = { title: "Workspace administration" };

export default async function Administration() {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner") notFound();
  const { data, error } = await db
    .from("audit_events")
    .select("id,entity,action,created_at")
    .eq("workspace_id", workspace.id)
    .order("id", { ascending: false })
    .limit(100);
  if (error) throw Error("Unable to load audit events.");
  const overview = await db.rpc("platform_overview");
  if (overview.error) throw Error("Unable to load platform overview.");
  const platform = overview.data as {
    workspaces: number;
    documents: number;
    plans: Record<string, number>;
  } | null;
  return (
    <>
      <h1>Workspace administration</h1>
      <p>
        {workspace.name} · {workspace.plan} plan
      </p>
      {platform && (
        <section className="ws-panel">
          <h2>Platform overview</h2>
          <p>
            {platform.workspaces} workspaces · {platform.documents} documents
          </p>
          {Object.entries(platform.plans).map(([plan, n]) => (
            <p key={plan}>
              {plan} · {n}
            </p>
          ))}
        </section>
      )}
      <section className="ws-panel">
        <h2>Activity log</h2>
        <p>Latest 100 changes in this workspace.</p>
        <ul className="ws-list">
          {data.map((e) => (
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
