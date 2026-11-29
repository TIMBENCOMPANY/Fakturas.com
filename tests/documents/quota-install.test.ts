import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";

it("initializes only a quota counter on a fresh destination and refuses an existing tenant database", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid); create schema storage; create table storage.buckets(id text);");
    const script = await readFile("scripts/tools-quota.sql", "utf8");
    const migration = await readFile("supabase/migrations/20261129005635_pdf_render_quota.sql", "utf8");
    const sql = script.replace(/^\\set ON_ERROR_STOP on$/m, "").replace(/^\\ir .*pdf_render_quota\.sql$/m, () => migration);
    await db.exec("create table public.workspaces(id uuid)");
    await expect(db.exec(sql)).rejects.toThrow("fresh quota-only project");
    await db.exec("rollback; drop table public.workspaces");
    await db.exec(sql);
    expect((await db.query("select environment,total from private.pdf_render_budget")).rows)
      .toEqual([{environment:"production",total:0}]);
    expect((await db.query("select table_name from information_schema.tables where table_schema='public'")).rows).toEqual([]);
  } finally {
    await db.close();
  }
});
