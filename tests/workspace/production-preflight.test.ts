import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";

function check(env: Record<string, string>, approvedProject: string) {
  return spawnSync(process.execPath, ["scripts/production-preflight.mjs", approvedProject], {
    env: { NODE_ENV: "test", ...env },
    encoding: "utf8",
  });
}

const ref = "abcdefghijklmnopqrst";
const config = {
  AUTH_SITE_ORIGIN: "https://fakturas.com",
  NEXT_PUBLIC_SUPABASE_URL: "https://" + ref + ".supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  PDF_RATE_LIMIT_SECRET: "a".repeat(64),
};
describe("offline production preflight", () => {
  it("requires an approved project and a limiter credential during Vercel production builds", () => {
    const production = { ...config, VERCEL_ENV: "production", FAKTURAS_PRODUCTION_PROJECT_REF: ref };
    expect(check(production, "--vercel-build").status).toBe(0);
    expect(check({ ...production, PDF_RATE_LIMIT_SECRET: "" }, "--vercel-build").status).toBe(1);
    expect(check({ ...production, FAKTURAS_PRODUCTION_PROJECT_REF: "" }, "--vercel-build").status).toBe(1);
    expect(check({ VERCEL_ENV: "preview" }, "--vercel-build").status).toBe(0);
  });
  it("accepts the expected database and disabled providers", () => {
    expect(check({ ...config, RESEND_ENABLED: "false" }, ref).status).toBe(0);
  });
  it("rejects the beta, a mismatched endpoint, provider activation and public secrets", () => {
    expect(check(config, "kpakzksduzbqkykhcwyu").status).toBe(1);
    const result = check({ ...config, AUTH_SITE_ORIGIN: "http://localhost",
      NEXT_PUBLIC_SUPABASE_URL: "https://other.example", OPENAI_DRAFTS_ENABLED: "true",
      NEXT_PUBLIC_BAD_KEY: "sb_secret_private_value" }, ref);
    expect(result.status).toBe(1);
    expect(result.stderr.trim().split(/\r?\n/)).toHaveLength(4);
    expect(result.stderr).not.toContain("private_value");
  });
});
