import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

async function readManifest(name) {
  return JSON.parse(await readFile(".next/server/" + name + ".json", "utf8"));
}

// Validate the emitted server entry points, including root-layout and metadata routes.
const pages = await readManifest("app-paths-manifest");
const expected = [
  "/_not-found/page", "/_global-error/page", "/robots.txt/route", "/sitemap.xml/route",
  "/(marketing)/page", "/(marketing)/pricing/page", "/(marketing)/privacy/page", "/(marketing)/terms/page",
  "/(marketing)/templates/page", "/(marketing)/templates/[slug]/page",
  "/(marketing)/tools/page", "/(marketing)/tools/[slug]/page",
  "/[locale]/[[...sections]]/page", "/generator/page", "/api/document-pdf/route",
];
assert.deepEqual(Object.keys(pages).sort(), expected.sort(), "Unexpected public-tools routing surface");
const actions = await readManifest("server-reference-manifest");
for (const runtime of ["node", "edge"]) {
  assert.deepEqual(Object.keys(actions[runtime]), [], "Public tools must ship without server actions");
}
const legacyPages = await readManifest("pages-manifest");
const internalPages = new Set(["/_app", "/_error", "/_document", "/404", "/500"]);
assert.ok(Object.keys(legacyPages).every(page => internalPages.has(page)), "Unexpected Pages Router entry");
console.log("Public-tools route allowlist verified. No server actions registered.");
