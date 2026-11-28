import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { emptyDraft, emptyItem } from "@/lib/documents/model";
const one = "10000000-0000-4000-8000-000000000001",
  two = "10000000-0000-4000-8000-000000000002",
  viewer = "10000000-0000-4000-8000-000000000003";
const ws = "20000000-0000-4000-8000-000000000001",
  other = "20000000-0000-4000-8000-000000000002";
const db = new PGlite();
async function asUser(id: string) {
  await db.exec("reset role;set role authenticated");
  await db.query("select set_config('test.user',$1,false)", [id]);
}
describe("PostgreSQL tenant integration", () => {
  beforeAll(async () => {
    await db.exec(`
 create schema auth;
 create role anon;create role authenticated;create role service_role bypassrls;
 create table auth.users (id uuid primary key,email text,last_sign_in_at timestamptz);
 create table auth.sessions (id uuid primary key,user_id uuid not null references auth.users on delete cascade,created_at timestamptz not null);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('session_id',current_setting('test.session',true)) $$;
 grant usage on schema auth to anon,authenticated;
 create schema storage;
 create function storage.allow_any_operation(allowed text[]) returns boolean language sql stable as $$
   select coalesce(current_setting('test.storage_op',true)=any(allowed),false)
 $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated;
 grant select,insert,delete on storage.objects to authenticated;
 `);
    for (const f of readdirSync("supabase/migrations").sort())
      await db.exec(readFileSync("supabase/migrations/" + f, "utf8"));
    await db.query("insert into auth.users(id) values($1),($2),($3)", [
      one,
      two,
      viewer,
    ]);
    await db.query(
      "insert into public.workspaces(id,owner_id,name) values($1,$2,'Acme'),($3,$4,'Elsewhere')",
      [ws, one, other, two],
    );
    await db.query(
      "insert into public.workspace_members values($1,$2,'viewer')",
      [ws, viewer],
    );
  });
  afterAll(async () => {
    await db.close();
  });
  it("isolates unfinished drafts, detects stale edits and issues exactly once", async () => {
    const id = crypto.randomUUID();
    const draft = emptyDraft();
    const save = (revision: number) =>
      db.query("select public.save_document_draft($1,$2,$3,$4) as rev", [
        ws,
        id,
        revision,
        JSON.stringify(draft),
      ]);
    const issue = (revision: number) =>
      db.query("select public.issue_saved_draft($1,$2,$3,$4) as id", [
        ws,
        id,
        revision,
        JSON.stringify(draft),
      ]);
    await asUser(one);
    expect((await save(0)).rows).toEqual([{ rev: 1 }]);
    await asUser(two);
    expect(
      (await db.query("select id from public.document_drafts")).rows,
    ).toEqual([]);
    await expect(save(1)).rejects.toThrow("Editing permission");
    await asUser(viewer);
    await expect(save(1)).rejects.toThrow("Editing permission");
    await asUser(one);
    draft.seller = "Test studio";
    draft.client = "Test client";
    draft.items = [
      { ...emptyItem(), description: "Consultation", price: "50" },
    ];
    expect((await save(1)).rows).toEqual([{ rev: 2 }]);
    await expect(issue(1)).rejects.toThrow("Draft changed");
    const issued = await issue(2);
    expect((await issue(2)).rows).toEqual(issued.rows);
    expect(
      (await db.query("select id from public.document_drafts")).rows,
    ).toHaveLength(0);
    await expect(save(0)).rejects.toThrow("Already issued");
  });
  it("limits reads, writes, exports and subscription changes by identity", async () => {
    await asUser(one);
    expect((await db.query("select name from public.workspaces")).rows).toEqual(
      [{ name: "Acme" }],
    );
    await expect(
      db.query(
        "insert into public.products(workspace_id,name,unit_price,currency,tax_bps) values($1,'Fractional yen',1.5,'JPY',0)",
        [ws],
      ),
    ).rejects.toThrow();
    await db.query(
      "insert into public.clients(workspace_id,name) values($1,'Alice')",
      [ws],
    );
    await expect(
      db.query(
        "insert into public.clients(workspace_id,name) values($1,'Wrong')",
        [other],
      ),
    ).rejects.toThrow();
    await expect(
      db.query("update public.workspaces set plan='business' where id=$1", [
        ws,
      ]),
    ).rejects.toThrow();
    expect(
      (
        await db.query(
          "select public.workspace_export($1)->'clients' as clients",
          [ws],
        )
      ).rows[0],
    ).toMatchObject({ clients: [{ name: "Alice" }] });
    await asUser(two);
    expect((await db.query("select * from public.clients")).rows).toHaveLength(
      0,
    );
    await expect(
      db.query("select public.workspace_export($1)", [ws]),
    ).rejects.toThrow();
    expect(
      (await db.query("select public.platform_overview() as overview")).rows,
    ).toEqual([{ overview: null }]);
    await asUser(viewer);
    expect((await db.query("select * from public.clients")).rows).toHaveLength(
      1,
    );
    expect(
      (await db.query("update public.clients set name='Wrong' returning id"))
        .rows,
    ).toHaveLength(0);
    expect(
      (await db.query("select * from public.audit_events")).rows,
    ).toHaveLength(0);
  });
  it("permits first sign-in onboarding and creates owner membership without granting tenant administration to callers", async () => {
    const newUser = "10000000-0000-4000-8000-000000000004";
    await db.exec("reset role");
    await db.query("insert into auth.users(id) values($1)", [newUser]);
    await asUser(newUser);
    await db.query(
      "insert into public.workspaces(owner_id,name,email) values($1,'NewCo','a@example.test')",
      [newUser],
    );
    expect(
      (await db.query("select role from public.workspace_members")).rows,
    ).toEqual([{ role: "owner" }]);
    await expect(
      db.query("insert into public.workspace_members values($1,$2,'owner')", [
        ws,
        newUser,
      ]),
    ).rejects.toThrow();
  });
  it("limits archive access and protects referenced objects during deletion", async () => {
    await db.exec("reset role");
    const doc = "30000000-0000-4000-8000-000000000001",
      name = ws + "/" + doc + ".pdf";
    await db.query(
      "insert into public.documents(id,workspace_id,request_id,kind,number,issued_on,due_on,currency,total_minor,payload) values($1,$2,gen_random_uuid(),'invoice','TEST',current_date,current_date,'USD',125,'{}')",
      [doc, ws],
    );
    await asUser(one);
    await db.query(
      "insert into storage.objects values('fakturas-documents',$1)",
      [name],
    );
    expect((await db.query("select name from storage.objects")).rows).toEqual([
      { name },
    ]);
    await expect(
      db.query("delete from public.workspaces where id=$1", [ws]),
    ).rejects.toThrow();
    await asUser(two);
    expect(
      (await db.query("select name from storage.objects where name=$1", [name]))
        .rows,
    ).toHaveLength(0);
    await expect(
      db.query("insert into storage.objects values('fakturas-documents',$1)", [
        ws + "/40000000-0000-4000-8000-000000000001.pdf",
      ]),
    ).rejects.toThrow();
    await asUser(viewer);
    await db.query("select set_config('test.storage_op','object.sign',false)");
    expect((await db.query("select name from storage.objects")).rows).toHaveLength(0);
    await db.query("select set_config('test.storage_op','object.get_authenticated',false)");
    expect(
      (await db.query("select name from storage.objects")).rows,
    ).toHaveLength(1);
    expect(
      (await db.query("delete from storage.objects returning name")).rows,
    ).toHaveLength(0);
    await asUser(one);
    await db.query("delete from storage.objects where name=$1", [name]);
    expect(
      (
        await db.query(
          "delete from public.workspaces where id=$1 returning id",
          [ws],
        )
      ).rows,
    ).toHaveLength(1);
  });
  it("requires fresh authentication and explicit email confirmation for erasure", async () => {
    await db.exec("reset role");
    const stale = "40000000-0000-4000-8000-000000000001";
    const fresh = "40000000-0000-4000-8000-000000000002";
    const foreign = "40000000-0000-4000-8000-000000000003";
    const revoked = "40000000-0000-4000-8000-000000000004";
    await db.query(
      "update auth.users set email='owner@example.test',last_sign_in_at=now() where id=$1",
      [one],
    );
    await db.query(
      "insert into auth.sessions values($1,$2,now()-interval '1 hour'),($3,$2,now()),($4,$5,now())",
      [stale, one, fresh, foreign, two],
    );
    await asUser(one);
    for (const session of ["", stale, foreign, revoked]) {
      await db.query("select set_config('test.session',$1,false)", [session]);
      await expect(
        db.query("select public.erase_account('owner@example.test')"),
      ).rejects.toThrow("Fresh sign-in required");
    }
    await db.query("select set_config('test.session',$1,false)", [fresh]);
    await expect(
      db.query("select public.erase_account('another@example.test')"),
    ).rejects.toThrow();
    await db.query("select public.erase_account('owner@example.test')");
    await db.exec("reset role");
    expect(
      (await db.query("select id from auth.users where id=$1", [one])).rows,
    ).toHaveLength(0);
    expect(
      (await db.query("select id from auth.users where id=$1", [two])).rows,
    ).toHaveLength(1);
  });
});
