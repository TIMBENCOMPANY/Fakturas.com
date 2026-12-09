import { defineConfig } from "@playwright/test";

const origin = process.env.FAKTURAS_ACCOUNT_ORIGIN;
if (!origin || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) || process.env.FAKTURAS_LOCAL_ACCOUNTS !== "1")
  throw new Error("Set the local account lab environment before running its browser tests.");
export default defineConfig({
  testDir: ".", testMatch: "lifecycle.spec.ts", outputDir: "./test-results", workers: 1, timeout: 120000,
  use: { baseURL: origin, launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
});
