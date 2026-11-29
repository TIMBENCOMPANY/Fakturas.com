import { describe, expect, it } from "vitest";
import { productionPreflight } from "../../scripts/production-preflight.mjs";

const ref = "abcdefghijklmnopqrst";
const config = {
  AUTH_SITE_ORIGIN: "https://fakturas.com",
  NEXT_PUBLIC_SUPABASE_URL: "https://" + ref + ".supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
};
describe("offline production preflight", () => {
  it("accepts the expected database and disabled providers", () => {
    expect(productionPreflight({ ...config, RESEND_ENABLED: "false" }, ref)).toEqual([]);
  });
  it("rejects the beta, a mismatched endpoint, provider activation and public secrets", () => {
    expect(productionPreflight(config, "kpakzksduzbqkykhcwyu")).not.toEqual([]);
    const issues = productionPreflight({ ...config, AUTH_SITE_ORIGIN: "http://localhost",
      NEXT_PUBLIC_SUPABASE_URL: "https://other.example", OPENAI_DRAFTS_ENABLED: "true",
      NEXT_PUBLIC_BAD_KEY: "sb_secret_private_value" }, ref);
    expect(issues).toHaveLength(4);
    expect(issues.join(" ")).not.toContain("private_value");
  });
});
