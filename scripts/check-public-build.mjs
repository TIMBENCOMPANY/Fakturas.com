import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { localAccountProfile } from "../lib/accounts/local-config.ts";

async function readManifest(name) {
  return JSON.parse(await readFile(".next/server/" + name + ".json", "utf8"));
}

// Validate the emitted server entry points, including root-layout and metadata routes.
const pages = await readManifest("app-paths-manifest");
const expected = [
  "/_not-found/page", "/_global-error/page", "/robots.txt/route", "/sitemap.xml/route",
  "/(marketing)/page", "/(marketing)/pricing/page", "/(marketing)/privacy/page", "/(marketing)/terms/page",
  "/(marketing)/templates/page", "/(marketing)/templates/[slug]/page", "/(marketing)/account/[entry]/page",
  ...["about","help","contact","faq"].map(slug => "/(marketing)/"+slug+"/page"),
  "/(marketing)/tools/page", "/(marketing)/tools/[slug]/page",
  "/[locale]/[[...sections]]/page", "/generator/page", "/api/document-pdf/route", "/metrics-frame/route",
];
if (localAccountProfile()) expected.push(
  "/(marketing)/account/access/route", "/(marketing)/account/confirm/route",
  "/(marketing)/account/local/[view]/page", "/(marketing)/account/session/page",
);
assert.deepEqual(Object.keys(pages).sort(), expected.sort(), "Unexpected routing surface for this profile");
const actions = await readManifest("server-reference-manifest");
for (const runtime of ["node", "edge"]) {
  assert.deepEqual(Object.keys(actions[runtime]), [], "Public tools must ship without server actions");
}
const legacyPages = await readManifest("pages-manifest");
const internalPages = new Set(["/_app", "/_error", "/_document", "/404", "/500"]);
assert.ok(Object.keys(legacyPages).every(page => internalPages.has(page)), "Unexpected Pages Router entry");
const serverOnly = [
  "kpakzksduzbqkykhcwyu",
  process.env.FAKTURAS_PRODUCTION_PROJECT_REF,
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  process.env.FAKTURAS_AUTH_PUBLISHABLE_KEY,
].filter(Boolean);
for await (const path of glob(".next/static/**/*.js")) {
  const chunk = await readFile(path, "utf8");
  assert.ok(serverOnly.every(value => !chunk.includes(value)), "Browser bundle contains a backend identifier");
}
console.log("Public-tools route allowlist verified. No server actions registered.");
