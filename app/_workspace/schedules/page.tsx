import { workspaceText } from "@/lib/i18n/workspace";
import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";

export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Invoice schedules")};
}

export default async function ScheduleQueue({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { db, workspace } = await requireWorkspace();
  const page = Math.min(
    100000,
    Math.max(1, parseInt((await searchParams).page ?? "1", 10) || 1),
  );
  const { data, error, count } = await db
    .from("invoice_review_queue")
    .select("id,number,client,next_on,remind_on,review_on", { count: "exact" })
    .eq("workspace_id", workspace.id)
    .not("review_on", "is", null)
    .order("review_on")
    .order("id")
    .range((page - 1) * 30, page * 30 - 1);
  if (error) throw Error("Could not load invoice schedules.");
  const today = new Date().toISOString().slice(0, 10);
  const t = workspaceText(workspace.locale);
  return (
    <section>
      <Link href="/workspace/documents">{t("← Documents")}</Link>
      <h1>{t("Invoice schedules")}</h1>
      <p>
        {t("Owners review each monthly invoice before issuing it. Payment reminders appear here on their review date in UTC.")}
      </p>
      {!data?.length ? (
        <p>
          {t("No scheduled reviews on this page. Open an issued invoice to set one up.")}
        </p>
      ) : (
        <ul className="doc-links">
          {data.map((s) => (
            <li key={s.id}>
              <Link href={"/workspace/schedules/" + s.id}>
                {s.number} · {s.client}
              </Link>
              {s.next_on && (
                <p>
                  {t("Monthly invoice")} ·{" "}
                  {s.next_on <= today ? t("Ready for review") : t("Scheduled")} ·{" "}
                  {s.next_on}
                </p>
              )}
              {s.remind_on && (
                <p>
                  {t("Payment reminder")} ·{" "}
                  {s.remind_on <= today ? t("Review due") : t("Scheduled")} ·{" "}
                  {s.remind_on}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <nav aria-label={t("Schedule pages")}>
        {page > 1 && <Link href={"?page=" + (page - 1)}>{t("Previous")}</Link>}{" "}
        {page * 30 < (count ?? 0) && (
          <Link href={"?page=" + (page + 1)}>{t("Next")}</Link>
        )}
      </nav>
    </section>
  );
}
