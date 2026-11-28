import Link from "next/link";
import { requireWorkspace } from "@/lib/db/server";

export const metadata = { title: "Invoice schedules" };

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
  return (
    <section>
      <Link href="/workspace/documents">← Documents</Link>
      <h1>Invoice schedules</h1>
      <p>
        Owners review each monthly invoice before issuing it. Payment reminders
        appear here on their review date in UTC.
      </p>
      {!data?.length ? (
        <p>
          No scheduled reviews on this page. Open an issued invoice to set one
          up.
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
                  Monthly invoice ·{" "}
                  {s.next_on <= today ? "Ready for review" : "Scheduled"} ·{" "}
                  {s.next_on}
                </p>
              )}
              {s.remind_on && (
                <p>
                  Payment reminder ·{" "}
                  {s.remind_on <= today ? "Review due" : "Scheduled"} ·{" "}
                  {s.remind_on}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Schedule pages">
        {page > 1 && <Link href={"?page=" + (page - 1)}>Previous</Link>}{" "}
        {page * 30 < (count ?? 0) && (
          <Link href={"?page=" + (page + 1)}>Next</Link>
        )}
      </nav>
    </section>
  );
}
