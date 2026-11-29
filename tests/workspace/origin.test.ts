import { afterEach, expect, it, vi } from "vitest";
import { authenticationOrigin } from "@/lib/db/origin";

afterEach(() => vi.unstubAllEnvs());

it("refuses cross-environment authentication origins", () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("AUTH_SITE_ORIGIN", "https://preview.example.com");
  expect(() => authenticationOrigin()).toThrow("canonical origin");
  vi.stubEnv("AUTH_SITE_ORIGIN", "https://fakturas.com");
  expect(authenticationOrigin()).toBe("https://fakturas.com");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_BRANCH_URL", "beta.example.com");
  expect(() => authenticationOrigin()).toThrow("branch origin");
});

it("uses the stable branch alias for preview email callbacks", () => {
  vi.stubEnv("AUTH_SITE_ORIGIN", "");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_URL", "invoice-123.example.com");
  vi.stubEnv("VERCEL_BRANCH_URL", "invoice-beta.example.com");
  expect(authenticationOrigin()).toBe("https://invoice-beta.example.com");
});

it("limits configured callback origins to HTTPS or local development", () => {
  vi.stubEnv("AUTH_SITE_ORIGIN", "https://beta.example.com/auth/confirm");
  expect(() => authenticationOrigin()).toThrow("Invalid authentication origin");
  vi.stubEnv("AUTH_SITE_ORIGIN", "http://beta.example.com");
  expect(() => authenticationOrigin()).toThrow("Invalid authentication origin");
  vi.stubEnv("AUTH_SITE_ORIGIN", "http://127.0.0.1:4187");
  expect(authenticationOrigin()).toBe("http://127.0.0.1:4187");
});
