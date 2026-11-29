import { afterEach, expect, it, vi } from "vitest";
import { hostedPdfAdmission } from "@/lib/documents/pdf-admission";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

const preview = "https://kpakzksduzbqkykhcwyu.supabase.co";
const headers = { "x-vercel-oidc-token": "test-token", "x-vercel-forwarded-for": "192.0.2.1" };
const request = (input: HeadersInit) => new Request("https://preview.example/api/document-pdf", {headers: input});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("sends only deployment identity and the platform client address to the isolated admission service", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  const call = vi.fn().mockResolvedValueOnce(new Response(null, {status: 204}))
    .mockResolvedValueOnce(new Response(null, {status: 429, headers: {"Retry-After": "23"}}))
    .mockRejectedValueOnce(Error("offline"));
  vi.stubGlobal("fetch", call);
  expect(await hostedPdfAdmission(request(headers))).toBeNull();
  const [url, options] = call.mock.calls[0];
  expect(String(url)).toBe(preview + "/functions/v1/pdf-admission");
  expect(options).toMatchObject({method: "POST", redirect: "error", cache: "no-store",
    headers: {"Authorization": "Bearer test-token", "x-fakturas-client": "192.0.2.1"}});
  expect(options.body).toBeUndefined();
  const limited = await hostedPdfAdmission(request(headers));
  expect(limited?.status).toBe(429);
  expect(limited?.headers.get("Retry-After")).toBe("23");
  expect((await hostedPdfAdmission(request(headers)))?.status).toBe(503);
});

it("fails closed on missing identity, untrusted client headers or a non-Supabase endpoint", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  const call = vi.fn();
  vi.stubGlobal("fetch", call);
  for (const values of [{}, {"x-vercel-oidc-token": "test", "x-forwarded-for": "192.0.2.1"},
    {...headers, "x-vercel-forwarded-for": "192.0.2.1, 192.0.2.2"}]) {
    expect((await hostedPdfAdmission(request(new Headers(Object.entries(values)))))?.status).toBe(503);
  }
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("FAKTURAS_PRODUCTION_PROJECT_REF", "kpakzksduzbqkykhcwyu");
  expect((await hostedPdfAdmission(request(headers)))?.status).toBe(503);
  vi.stubEnv("FAKTURAS_PRODUCTION_PROJECT_REF", "https://example.com");
  expect((await hostedPdfAdmission(request(headers)))?.status).toBe(503);
  expect(call).not.toHaveBeenCalled();
});

it("enforces client and aggregate budgets, environment binding, reset and role grants in PostgreSQL", async () => {
  const db = new PGlite();
  try {
    await db.exec("create schema private; create role anon; create role authenticated; create role service_role bypassrls");
    await db.exec(await readFile("supabase/migrations/20261129005635_pdf_render_quota.sql", "utf8"));
    const tag = "a".repeat(64);
    const consume = async (client: string, environment = "preview") =>
      (await db.query<{retry: number}>("select public.consume_pdf_render($1,$2) as retry", [environment,client])).rows[0].retry;
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await expect(consume(tag)).rejects.toThrow(/permission denied/);
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    await expect(consume(tag)).rejects.toThrow(/no rows/);
    await db.exec("reset role; insert into private.pdf_render_budget(environment) values ('preview'); set role service_role");
    await expect(consume(tag, "production")).rejects.toThrow(/environment/);
    await expect(consume("arbitrary")).rejects.toThrow(/Invalid/);
    expect(await consume(tag)).toBe(0);
    await db.query("update private.pdf_render_budget set clients=jsonb_build_object($1::text,15),total=119,window_start=date_trunc('minute',clock_timestamp())", [tag]);
    expect(await consume(tag)).toBeGreaterThan(0);
    expect(await consume("b".repeat(64))).toBe(0);
    expect(await consume("c".repeat(64))).toBeGreaterThan(0);
    await db.exec("update private.pdf_render_budget set window_start=clock_timestamp()-interval '2 minutes'");
    expect(await consume(tag)).toBe(0);
    expect((await db.query("select total,clients from private.pdf_render_budget")).rows[0]).toEqual({total: 1, clients: {[tag]: 1}});
  } finally {
    await db.close();
  }
});
