import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";

function check(env: Record<string, string>, approvedProject: string) {
  return spawnSync(process.execPath, ["scripts/production-preflight.mjs", approvedProject], {
    env: { NODE_ENV: "test", ...env },
    encoding: "utf8",
  });
}

const ref = "abcdefghijklmnopqrst";
const config = { FAKTURAS_PRODUCTION_PROJECT_REF: ref };
describe("offline production preflight", () => {
  it("requires the independently approved database during Vercel production builds", () => {
    const production = { ...config, VERCEL_ENV: "production", FAKTURAS_PRODUCTION_PROJECT_REF: ref };
    expect(check(production, "--vercel-build").status).toBe(0);
    expect(check({ ...production, FAKTURAS_PRODUCTION_PROJECT_REF: "" }, "--vercel-build").status).toBe(1);
    const preview = { ...config, VERCEL_ENV: "preview", NEXT_PUBLIC_SUPABASE_URL: "https://kpakzksduzbqkykhcwyu.supabase.co" };
    expect(check(preview, "--vercel-build").status).toBe(0);
    expect(check({ VERCEL_ENV: "preview" }, "--vercel-build").status).toBe(0);
    expect(check({ ...preview, RESEND_ENABLED: "true" }, "--vercel-build").status).toBe(1);
    expect(check({ ...preview, FAKTURAS_LOCAL_ACCOUNTS: "1" }, "--vercel-build").status).toBe(1);
    expect(check({ ...production, FAKTURAS_AUTH_URL: "http://127.0.0.1:54321" }, "--vercel-build").status).toBe(1);
  });
  it("accepts the expected database and disabled providers", () => {
    expect(check({ ...config, RESEND_ENABLED: "false" }, ref).status).toBe(0);
  });
  it("rejects the beta, a mismatched endpoint, provider activation and public secrets", () => {
    expect(check(config, "kpakzksduzbqkykhcwyu").status).toBe(1);
    expect(check({}, ref).status).toBe(1);
    expect(check(config, "abcdefghijklmnopqrsv").status).toBe(1);
    const result = check({ ...config, SUPABASE_SERVICE_ROLE_KEY: "forbidden",
      NEXT_PUBLIC_SUPABASE_URL: "https://other.example", OPENAI_DRAFTS_ENABLED: "true",
      NEXT_PUBLIC_BAD_KEY: "sb_secret_private_value" }, ref);
    expect(result.status).toBe(1);
    expect(result.stderr.trim().split(/\r?\n/)).toHaveLength(4);
    expect(result.stderr).not.toContain("private_value");
  });
});
