import { beforeAll, afterAll, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { plans } from "@/lib/billing/plans";
import { readFile, readdir } from "node:fs/promises";
import {
  calculate,
  currencies,
  type Currency,
  emptyDraft,
  emptyItem,
} from "@/lib/documents/model";
const db = new PGlite();
const a = crypto.randomUUID(),
  b = crypto.randomUUID(),
  w = crypto.randomUUID();
const draft = {
  ...emptyDraft(),
  seller: "Atelier",
  client: "Marie",
  items: [
    {
      ...emptyItem(),
      description: "Service",
      price: "19.99",
      quantity: "2.5",
      discount: "10",
      vat: "20",
    },
  ],
};
const issue = (request = crypto.randomUUID(), doc = draft) =>
  db.query<{ id: string }>("select public.issue_document($1,$2,$3) as id", [
    w,
    request,
    JSON.stringify(doc),
  ]);
const identity = (id: string) =>
  db.query("select set_config('app.actor',$1,false)", [id]);
beforeAll(async () => {
  await db.exec(
    "create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.actor',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;",
  );
  for (const f of (await readdir("supabase/migrations"))
    .sort()
    .filter(
      (f) =>
        f.endsWith("_workspace.sql") ||
        f.endsWith("_documents.sql") ||
        f.endsWith("_invoice_template_family.sql") ||
        f.endsWith("_document_delivery.sql") ||
        f.endsWith("_ai_drafts.sql"),
    ))
    await db.exec(await readFile("supabase/migrations/" + f, "utf8"));
  await db.query("insert into auth.users values ($1),($2)", [a, b]);
  await db.query(
    "insert into public.workspaces(id,owner_id,name) values($1,$2,'Studio')",
    [w, a],
  );
  await db.exec("set role authenticated");
  await identity(a);
});
afterAll(() => db.close());
it("issues both new stationery designs and rejects an unknown template", async () => {
  await db.exec("begin");
  try {
    for (const template of ["meridian", "pavilion"]) {
      expect((await issue(crypto.randomUUID(), { ...draft, template })).rows[0].id).toBeTruthy();
    }
    await expect(issue(crypto.randomUUID(), { ...draft, template:"unknown" })).rejects.toThrow("Invalid document fields");
  } finally {
    await db.exec("rollback");
  }
});
it.each(plans)("enforces the published $name quota at $limit documents", async ({ name, limit }) => {
  await db.exec("begin");
  try {
    await db.exec("reset role");
    await db.query("update public.workspaces set plan=$1 where id=$2", [name.toLowerCase(), w]);
    await db.query(`insert into public.documents
      (workspace_id,request_id,kind,number,issued_on,due_on,currency,total_minor,payload)
      select $1,gen_random_uuid(),'quote','SEED-'||n,current_date,current_date,'USD',0,'{}'
      from generate_series(1,$2::integer-1) as n`, [w, limit]);
    await db.exec("set role authenticated");
    await identity(a);
    const request = crypto.randomUUID();
    const last = await issue(request);
    expect((await issue(request)).rows).toEqual(last.rows);
    await expect(issue()).rejects.toThrow("Monthly document limit reached");
  } finally {
    await db.exec("rollback");
  }
});
it("matches preview and PostgreSQL rounding across every supported currency", async () => {
  for (const currency of Object.keys(currencies) as Currency[]) {
    const digits = currencies[currency];
    const price = digits === 0 ? "37" : "37." + "1".repeat(digits);
    const items = [
      {
        ...emptyItem(),
        description: "Fractional service",
        price,
        quantity: "2.375",
        discount: "12.57",
        vat: "18.5",
      },
      {
        ...emptyItem(),
        description: "Credit in full",
        price,
        quantity: "1",
        discount: "100",
        vat: "5",
      },
    ];
    await db.exec("begin");
    try {
      const record = await issue(crypto.randomUUID(), {
        ...draft,
        currency,
        items,
      });
      const { rows } = await db.query<{ amount: string }>(
        "select total_minor::text as amount from public.documents where id=$1",
        [record.rows[0].id],
      );
      expect(rows[0].amount, currency).toBe(
        calculate(items, currency).total.toString(),
      );
    } finally {
      await db.exec("rollback");
    }
  }
});
it("requires owner opt-in and enforces per-user and shared workspace AI quotas", async () => {
  const ws = crypto.randomUUID();
  const users = Array.from({ length: 3 }, () => crypto.randomUUID());
  await db.exec("reset role");
  await db.query("insert into auth.users values($1),($2),($3)", users);
  await db.query(
    "insert into public.workspaces(id,owner_id,name) values($1,$2,'AI test')",
    [ws, users[0]],
  );
  await db.query(
    "insert into public.workspace_members values($1,$2,'editor'),($1,$3,'editor')",
    [ws, users[1], users[2]],
  );
  await db.exec("set role authenticated");
  const reserve = () =>
    db.query("select public.reserve_ai_suggestion($1)", [ws]);
  await identity(users[0]);
  await expect(reserve()).rejects.toThrow("unavailable");
  await db.query(
    "update public.workspaces set ai_drafts_enabled=true where id=$1",
    [ws],
  );
  await identity(b);
  await expect(reserve()).rejects.toThrow("unavailable");
  for (const [i, u] of users.entries()) {
    await identity(u);
    for (let n = 0; n < (i === 2 ? 5 : 10); n++) await reserve();
    await expect(reserve()).rejects.toThrow("allowance");
  }
  await identity(a);
});
it("preserves numbering, quotas, totals, status and tenant isolation across document operations", async () => {
  const request = crypto.randomUUID();
  const id = (await issue(request)).rows[0].id;
  expect((await issue(request)).rows[0].id).toBe(id);
  await expect(issue(request, { ...draft, client: "Changed" })).rejects.toThrow(
    "Request already used",
  );
  expect(
    (await db.query("select number,total_minor from public.documents")).rows,
  ).toEqual([{ number: "INV-00001", total_minor: 5398 }]);
  await expect(
    db.query("update public.documents set currency='JPY'"),
  ).rejects.toThrow();
  await identity(b);
  expect((await db.query("select id from public.documents")).rows).toEqual([]);
  await expect(issue()).rejects.toThrow("Permission denied");
  await expect(
    db.query("select public.change_document_share($1,$2,false)", [w, id]),
  ).rejects.toThrow("Permission denied");
  await identity(a);
  const token = (
    await db.query<{ v: string }>(
      "select public.change_document_share($1,$2,false) as v",
      [w, id],
    )
  ).rows[0].v;
  await db.exec("set role anon");
  expect(
    (
      await db.query("select number from public.read_shared_document($1)", [
        token,
      ])
    ).rows,
  ).toEqual([{ number: "INV-00001" }]);
  await db.exec("set role authenticated");
  await db.query("select public.change_document_share($1,$2,true)", [w, id]);
  expect(
    (
      await db.query("select number from public.read_shared_document($1)", [
        token,
      ])
    ).rows,
  ).toEqual([]);
  await db.query("select public.set_document_status($1,$2,'paid')", [w, id]);
  await expect(
    db.query("select public.set_document_status($1,$2,'sent')", [w, id]),
  ).rejects.toThrow("Invalid document state");
  await expect(
    issue(crypto.randomUUID(), {
      ...draft,
      items: [{ ...draft.items[0], price: "-1" }],
    }),
  ).rejects.toThrow();
  for (let n = 0; n < 4; n++) await issue();
  await expect(issue()).rejects.toThrow("Monthly document limit reached");
});
