import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { beforeAll, beforeEach, afterAll, expect, it } from "vitest";
import { emptyDraft, emptyItem } from "@/lib/documents/model";
const db = new PGlite();
const owner = crypto.randomUUID(),
  other = crypto.randomUUID(),
  editor = crypto.randomUUID();
const workspace = crypto.randomUUID(),
  foreign = crypto.randomUUID();
const draft = {
  ...emptyDraft(),
  date: "2024-01-01",
  due: "2024-01-15",
  seller: "Studio",
  client: "Buyer",
  items: [{ ...emptyItem(), description: "Retainer", price: "100.00" }],
};
let source: string;
const signIn = (actor: string) =>
  db.query("select set_config('test.uid',$1,false)", [actor]);
const save = (
  id: string,
  revision: number,
  next: string | null,
  delay: number | null,
) =>
  db.query("select public.configure_invoice_schedule($1,$2,$3,$4,$5)", [
    workspace,
    id,
    revision,
    next,
    delay,
  ]);
const issue = async (id: string, cycle: string, revision: number) =>
  (
    await db.query<{ id: string }>(
      "select public.issue_due_invoice($1,$2,$3,$4) as id",
      [workspace, id, cycle, revision],
    )
  ).rows[0].id;
const original = async () =>
  (
    await db.query<{ id: string }>(
      "select public.issue_document($1,$2,$3) as id",
      [workspace, crypto.randomUUID(), JSON.stringify(draft)],
    )
  ).rows[0].id;
beforeAll(async () => {
  await db.exec(
    "create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;",
  );
  for (const name of (await readdir("supabase/migrations"))
    .sort()
    .filter((n) =>
      /_(workspace|documents|invoice_schedules|workspace_drafts)\.sql$/.test(n),
    ))
    await db.exec(await readFile("supabase/migrations/" + name, "utf8"));
  await db.query("insert into auth.users values($1),($2),($3)", [
    owner,
    other,
    editor,
  ]);
  await db.query(
    "insert into public.workspaces(id,owner_id,name) values($1,$2,'Owner workspace'),($3,$4,'Foreign workspace')",
    [workspace, owner, foreign, other],
  );
  await db.query(
    "insert into public.workspace_members values($1,$2,'editor')",
    [workspace, editor],
  );
});
beforeEach(async () => {
  await db.exec("reset role; delete from public.documents; set role authenticated");
  await signIn(owner);
  source = await original();
});
afterAll(() => db.close());
it("retains the original day through leap and short months in UTC", async () => {
  await db.exec("reset role");
  try {
    expect(
      (
        await db.query(
          "select private.next_invoice_month('2024-01-31',31)::text as leap, private.next_invoice_month('2024-02-29',31)::text as march,private.next_invoice_month('2025-01-30',30)::text as feb,private.next_invoice_month('2025-02-28',30)::text as restored",
        )
      ).rows[0],
    ).toEqual({
      leap: "2024-02-29",
      march: "2024-03-31",
      feb: "2025-02-28",
      restored: "2025-03-30",
    });
  } finally {
    await db.exec("set role authenticated");
  }
});
it("requires opt-in, checks revision and creates one immutable occurrence with the original terms", async () => {
  expect(
    (await db.query("select * from public.invoice_review_queue")).rows,
  ).toHaveLength(0);
  await expect(issue(source, "2024-01-31", 0)).rejects.toThrow();
  await save(source, 0, "2024-01-31", 2);
  await expect(save(source, 0, "2024-02-01", 2)).rejects.toThrow();
  const id = await issue(source, "2024-01-31", 1);
  expect(await issue(source, "2024-01-31", 1)).toBe(id);
  expect(
    (
      await db.query(
        "select issued_on::text,due_on::text,total_minor::text,status from public.documents where id=$1",
        [id],
      )
    ).rows[0],
  ).toEqual({
    issued_on: "2024-01-31",
    due_on: "2024-02-14",
    total_minor: "10000",
    status: "issued",
  });
  expect(
    (
      await db.query(
        "select next_on::text,remind_on::text from public.invoice_review_queue where id=$1",
        [source],
      )
    ).rows[0],
  ).toEqual({ next_on: "2024-02-29", remind_on: "2024-01-17" });
  expect(
    (
      await db.query(
        "select next_on::text,remind_on::text from public.invoice_review_queue where id=$1",
        [id],
      )
    ).rows[0],
  ).toEqual({ next_on: null, remind_on: "2024-02-16" });
  await db.query("select public.review_payment_reminder($1,$2,2)", [
    workspace,
    source,
  ]);
  expect(
    (
      await db.query(
        "select remind_on from public.invoice_review_queue where id=$1",
        [source],
      )
    ).rows[0],
  ).toEqual({ remind_on: null });
  await db.query("select public.set_document_status($1,$2,'paid')", [
    workspace,
    id,
  ]);
  expect(
    (
      await db.query(
        "select remind_on from public.invoice_review_queue where id=$1",
        [id],
      )
    ).rows[0],
  ).toEqual({ remind_on: null });
  const exported = (
    await db.query<{
      body: {
        drafts: unknown[];
        invoice_schedules: unknown[];
        invoice_occurrences: unknown[];
      };
    }>("select public.workspace_export($1) as body", [workspace])
  ).rows[0].body;
  expect(exported.drafts).toEqual([]);
  expect(exported.invoice_schedules).toHaveLength(2);
  expect(exported.invoice_occurrences).toHaveLength(1);
});
it("isolates schedule and reminder records and restricts changes to owners", async () => {
  await save(source, 0, "2024-01-31", 2);
  await issue(source, "2024-01-31", 1);
  await signIn(other);
  expect(
    (await db.query("select * from public.invoice_review_queue")).rows,
  ).toHaveLength(0);
  expect(
    (await db.query("select * from public.invoice_occurrences")).rows,
  ).toHaveLength(0);
  await expect(save(source, 3, null, null)).rejects.toThrow();
  await expect(issue(source, "2024-01-31", 1)).rejects.toThrow();
  await signIn(editor);
  expect(
    (await db.query("select * from public.invoice_review_queue")).rows,
  ).toHaveLength(2);
  await expect(
    db.query("update public.invoice_schedules set next_on=null"),
  ).rejects.toThrow();
  await expect(issue(source, "2024-02-29", 3)).rejects.toThrow();
  await expect(
    db.query("select public.review_payment_reminder($1,$2,3)", [
      workspace,
      source,
    ]),
  ).rejects.toThrow();
  await signIn(owner);
});
it("refuses future and canceled cycles and rolls back an occurrence when the free limit is reached", async () => {
  await save(source, 0, "2099-01-31", null);
  await expect(issue(source, "2099-01-31", 1)).rejects.toThrow();
  await save(source, 1, null, null);
  await expect(issue(source, "2099-01-31", 1)).rejects.toThrow();
  await save(source, 2, "2024-02-29", null);
  await original();
  await original();
  await original();
  await original();
  await expect(issue(source, "2024-02-29", 3)).rejects.toThrow(/limit/i);
  expect(
    (
      await db.query(
        "select next_on::text,revision from public.invoice_schedules where id=$1",
        [source],
      )
    ).rows[0],
  ).toEqual({ next_on: "2024-02-29", revision: 3 });
  expect(
    (await db.query("select * from public.invoice_occurrences")).rows,
  ).toHaveLength(0);
});
