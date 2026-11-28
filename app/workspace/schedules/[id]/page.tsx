import Link from "next/link";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/db/server";
import { money, type Currency } from "@/lib/documents/model";
import { scheduleAction } from "../actions";

const messages: Record<string, string> = {
  owner: "Only the workspace owner can change a schedule.",
  invalid: "Check the date and reminder delay.",
  date: "Choose a date after the source and every previously issued monthly invoice.",
  changed:
    "The schedule changed or the action is unavailable. Review the current details and try again.",
  limit:
    "The workspace has reached its monthly document limit. This occurrence is still waiting for review.",
  saved: "Schedule saved.",
  reviewed: "Payment reminder marked reviewed.",
};
export const metadata = { title: "Schedule details" };

export default async function Settings({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { db, workspace, role } = await requireWorkspace();
  const { id } = await params;
  const [invoice, settings, queue] = await Promise.all([
    db
      .from("documents")
      .select("number,status,total_minor,currency,due_on,payload->>client")
      .eq("workspace_id", workspace.id)
      .eq("id", id)
      .eq("kind", "invoice")
      .maybeSingle(),
    db
      .from("invoice_schedules")
      .select("next_on,reminder_days,reminder_reviewed_at,revision")
      .eq("workspace_id", workspace.id)
      .eq("id", id)
      .maybeSingle(),
    db
      .from("invoice_review_queue")
      .select("remind_on")
      .eq("workspace_id", workspace.id)
      .eq("id", id)
      .maybeSingle(),
  ]);
  if (invoice.error || settings.error || queue.error)
    throw Error("Could not load schedule.");
  if (!invoice.data) notFound();
  const doc = invoice.data,
    s = settings.data,
    remindOn = queue.data?.remind_on;
  const today = new Date().toISOString().slice(0, 10);
  const amount = money(BigInt(doc.total_minor), doc.currency as Currency);
  const fields = (
    <>
      <input type="hidden" name="source" value={id} />
      <input type="hidden" name="revision" value={s?.revision ?? 0} />
    </>
  );
  const result = (await searchParams).result ?? "";
  return (
    <section>
      <Link href="/workspace/schedules">← Invoice schedules</Link>
      <h1>Schedule for {doc.number}</h1>
      <p>
        <Link href={"/workspace/documents/" + id}>View source invoice</Link> ·{" "}
        {doc.client} · {amount}
      </p>
      {messages[result] && (
        <p role={["saved", "reviewed"].includes(result) ? "status" : "alert"}>
          {messages[result]}
        </p>
      )}
      <section className="ws-card">
        <h2>Monthly invoice</h2>
        <p>
          {s?.next_on
            ? "Next issue date · " + s.next_on + " UTC"
            : "Monthly schedule is off."}
        </p>
        {s?.next_on && s.next_on <= today && role === "owner" && (
          <form action={scheduleAction}>
            {fields}
            <input type="hidden" name="cycle" value={s.next_on} />
            <p>
              Issue one invoice for {doc.client} dated {s.next_on}, using the
              source line items and payment terms. Delivery is a separate action
              on the issued invoice.
            </p>
            <button name="action" value="issue">
              Issue this occurrence
            </button>
          </form>
        )}
      </section>
      <section className="ws-card">
        <h2>Payment reminder</h2>
        <p>
          {doc.status === "paid"
            ? "Paid · no payment review due."
            : s?.reminder_reviewed_at
              ? "Reviewed · " + s.reminder_reviewed_at.slice(0, 10)
              : remindOn
                ? "Review date · " + remindOn + " UTC"
                : "Payment reminder is off."}
        </p>
        {remindOn && remindOn <= today && (
          <>
            <p>
              Follow up with {doc.client} about {doc.number}. The outstanding
              amount is {amount}, due{" "}
              {doc.due_on}.
            </p>
            {role === "owner" && (
              <form action={scheduleAction}>
                {fields}
                <button name="action" value="review">
                  Mark reviewed
                </button>
              </form>
            )}
          </>
        )}
      </section>
      {role === "owner" && (
        <section className="ws-card">
          <h2>Schedule settings</h2>
          <form action={scheduleAction}>
            {fields}
            <label>
              Next monthly issue date
              <input
                type="date"
                name="next_on"
                defaultValue={s?.next_on ?? ""}
              />
            </label>
            <p>
              Clear the date to stop repeats. A month-end start stays at
              month-end. Other dates use the same day or the last available day
              in shorter months.
            </p>
            <label>
              Payment reminder delay in days
              <input
                type="number"
                min="0"
                max="90"
                step="1"
                name="reminder_days"
                defaultValue={s?.reminder_days ?? ""}
              />
            </label>
            <p>
              Use 0 for the payment due date, or leave blank to turn reminders
              off. Future occurrences inherit this delay. Reminders appear in
              your workspace for manual follow-up.
            </p>
            <button name="action" value="save">
              Save schedule
            </button>
          </form>
        </section>
      )}
    </section>
  );
}
