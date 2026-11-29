import assert from "node:assert/strict";

const local = process.argv[2] === "--local-ci";
const origin = local ? "http://127.0.0.1:4187" : "https://fakturas.com";
async function read(path) {
  return fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(15000) });
}

try {
  const [home, sitemap, workspace, callback] = await Promise.all(
    ["/", "/sitemap.xml", "/workspace", "/auth/confirm"].map(read),
  );
  assert.equal(home.status, 200, "Homepage unavailable");
  assert.match(await home.text(), /<h1\b/, "Homepage markup missing");
  assert.equal(sitemap.status, 200, "Sitemap unavailable");
  assert.match(await sitemap.text(), /<loc>https:\/\/fakturas\.com\/ar\/pricing<\/loc>/, "Localized sitemap unavailable");
  for (const [route, response] of [["workspace",workspace], ["callback",callback]]) {
    assert.equal(response.status, 404, route + " must be unavailable");
    assert.equal(response.headers.get("set-cookie"), null, route + " must not create a session");
    await response.body?.cancel();
  }
  console.log("Homepage, localized sitemap, workspace boundary and callback rejection passed.");
} catch (error) {
  console.error("Release probe failed.", error instanceof Error ? error.message : "");
  process.exitCode = 1;
}
