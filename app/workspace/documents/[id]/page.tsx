import { workspaceText, recordLabel } from "@/lib/i18n/workspace";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/db/server";
import { Preview } from "@/lib/documents/Preview";
import { Controls } from "./controls";
import "@/lib/documents/document.css";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Issued document")};
}

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { db, workspace, role } = await requireWorkspace(),
    { id } = await params;
  const { data } = await db
    .from("documents")
    .select("number,payload,status,kind")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const canEmail = Boolean(
    data.payload.email &&
      process.env.RESEND_ENABLED === "true" &&
      process.env.RESEND_FROM &&
      process.env.RESEND_API_KEY,
  );
  const t = workspaceText(workspace.locale);
  return (
    <div className="doc-shell">
      <div className="doc-detail">
        <Link href="/workspace/documents">{t("← Documents")}</Link>
        <h1>{data.number}</h1>
        <p>{t("Status")} · {recordLabel(data.status, workspace.locale)}</p>
        <div className="doc-actions">
          {data.kind === "invoice" && <Link href={"/workspace/schedules/"+id}>{t("Monthly schedule and reminders")}</Link>}
          {role !== "viewer" && (
            <Link href={"/workspace/documents/new?copy=" + id}>
              {data.kind === "quote"
                ? t("Create invoice from quote")
                : t("Repeat invoice")}
            </Link>
          )}
          <a
            className="doc-link-btn"
            href={"/workspace/documents/" + id + "/pdf"}
          >
            {t("Download PDF")}
          </a>
          {role === "owner" && (
            <Link href={"/workspace/archive?id=" + id}>{t("Archive PDF")}</Link>
          )}
        </div>
        {role !== "viewer" && (
          <Controls
            locale={workspace.locale}
            id={id}
            kind={data.kind}
            status={data.status}
            canEmail={canEmail}
          />
        )}
        <Preview draft={data.payload} number={data.number} />
      </div>
    </div>
  );
}
