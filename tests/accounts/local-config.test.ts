import { expect, it } from "vitest";
import { localAccountConfig } from "@/lib/accounts/local-config";

const env = {
  NODE_ENV: "test" as const, FAKTURAS_LOCAL_ACCOUNTS: "1",
  FAKTURAS_ACCOUNT_ORIGIN: "http://127.0.0.1:4187",
  FAKTURAS_AUTH_URL: "http://127.0.0.1:54321",
  FAKTURAS_AUTH_PUBLISHABLE_KEY: "test-public-key",
};
it("requires explicit local activation, a matching host and two exact loopback origins", () => {
  expect(localAccountConfig("127.0.0.1:4187", env)).toBeTruthy();
  for (const override of [
    { FAKTURAS_LOCAL_ACCOUNTS: "0" }, { VERCEL_ENV: "production" }, { VERCEL: "1" },
    { FAKTURAS_AUTH_URL: "https://example.supabase.co" }, { FAKTURAS_AUTH_URL: "http://127.0.0.1:54321/auth" },
    { FAKTURAS_ACCOUNT_ORIGIN: "https://fakturas.com" }, { FAKTURAS_AUTH_PUBLISHABLE_KEY: "" },
  ]) expect(localAccountConfig("127.0.0.1:4187", { ...env, ...override })).toBeNull();
  expect(localAccountConfig("fakturas.com", env)).toBeNull();
});
