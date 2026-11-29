import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("the release availability monitor passes against the local release build", () => {
  expect(execFileSync(process.execPath, ["scripts/release-probe.mjs", "--local-ci"], {encoding: "utf8"})).toContain("passed");
});
