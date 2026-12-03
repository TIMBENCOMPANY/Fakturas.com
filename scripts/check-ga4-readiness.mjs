import assert from "node:assert/strict";

// Synthetic, public-page events only. No browser tag or visitor identifiers.
const body = {
  client_id: "1000000000.1000000000",
  validation_behavior: "ENFORCE_RECOMMENDATIONS",
  consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
  events: ["en","fr","es","ar","de"].map(language => ({
    name: "page_view",
    params: {
      page_location: "https://fakturas.com" + (language === "en" ? "" : "/" + language) + "/tools",
      language,
    },
  })),
};
for (const {params} of body.events) {
  const url = new URL(params.page_location);
  assert.equal(url.origin, "https://fakturas.com");
  assert.equal(url.search + url.hash, "");
  assert.match(url.pathname, /^\/(?:fr\/|es\/|ar\/|de\/)?tools$/);
}
if (process.argv.includes("--validate-with-google")) {
  const id = process.env.FAKTURAS_GA4_MEASUREMENT_ID;
  const secret = process.env.FAKTURAS_GA4_API_SECRET;
  assert.ok(/^G-[A-Z0-9]+$/.test(id ?? "") && secret, "Set dedicated FAKTURAS validation credentials.");
  const endpoint = new URL("https://www.google-analytics.com/debug/mp/collect");
  endpoint.searchParams.set("measurement_id",id);
  endpoint.searchParams.set("api_secret",secret);
  const res = await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),
    headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  assert.ok(res.ok, "GA4 validation endpoint failed");
  assert.deepEqual((await res.json()).validationMessages, []);
  console.log("GA4 accepted the synthetic event format at the debug endpoint.");
} else {
  console.log("Validated five localized synthetic page views offline. Live collection is disabled.");
}
