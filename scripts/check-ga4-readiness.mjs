import assert from "node:assert/strict";

// Synthetic, public-page events only. No browser tag or visitor identifiers.
const body = {
  client_id: "1000000000.1000000000",
  validation_behavior: "ENFORCE_RECOMMENDATIONS",
  consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
  events: ["invoice_created","pdf_download","template_selected","calculator_used"].map(name => ({name})),
};
for (const entry of body.events) {
  assert.deepEqual(Object.keys(entry), ["name"]);
  assert.match(entry.name, /^[a-z_]+$/);
}
if (process.argv.includes("--validate-with-google")) {
  const id = process.env.FAKTURAS_GA4_MEASUREMENT_ID;
  const secret = process.env.FAKTURAS_GA4_API_SECRET;
  assert.ok(id === "G-NQ95J6SS1T" && secret, "Set dedicated FAKTURAS validation credentials.");
  const endpoint = new URL("https://www.google-analytics.com/debug/mp/collect");
  endpoint.searchParams.set("measurement_id",id);
  endpoint.searchParams.set("api_secret",secret);
  const res = await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),
    headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  assert.ok(res.ok, "GA4 validation endpoint failed");
  assert.deepEqual((await res.json()).validationMessages, []);
  console.log("GA4 accepted the synthetic event format at the debug endpoint.");
} else {
  console.log("Validated the four allowlisted synthetic actions offline; no Google request was made.");
}
