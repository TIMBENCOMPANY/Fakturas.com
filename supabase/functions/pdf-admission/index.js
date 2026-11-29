import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.2.18";
import { isIP } from "node:net";

const team = "tim-ben-s-projects";
const project = "fakturas-com";
const issuer = "https://oidc.vercel.com/" + team;
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"));
const text = new TextEncoder();
const deny = status => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

Deno.serve(async req => {
  if (req.method !== "POST") return deny(405);
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return deny(401);
  let environment;
  try {
    const { payload } = await jwtVerify(auth.slice(7), keys, {
      algorithms: ["RS256"], issuer, audience: "https://vercel.com/" + team,
      requiredClaims: ["sub", "exp", "iat", "nbf", "environment", "owner_id", "project_id"],
    });
    environment = payload.environment;
    if ((environment !== "preview" && environment !== "production") ||
        payload.owner_id !== "team_46BmHiGRx9XfKzN5Vaqu5rn4" ||
        payload.project_id !== "prj_NjqaFqikS01zMxXo9UPfkb7tJzyJ" ||
        payload.sub !== "owner:" + team + ":project:" + project + ":environment:" + environment)
      return deny(403);
  } catch {
    return deny(401);
  }
  const ip = req.headers.get("x-fakturas-client") ?? "";
  if (!isIP(ip)) return deny(400);
  try {
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret) return deny(503);
    const key = await crypto.subtle.importKey("raw", text.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const day = new Date().toISOString().slice(0, 10);
    const signature = await crypto.subtle.sign("HMAC", key, text.encode("pdf:" + day + ":" + ip));
    const tag = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2,"0")).join("");
    const result = await fetch(new URL("/rest/v1/rpc/consume_pdf_render", Deno.env.get("SUPABASE_URL")), {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(4000),
      headers: { apikey: secret, Authorization: "Bearer " + secret, "Content-Type": "application/json" },
      body: JSON.stringify({ p_environment: environment, p_client: tag }),
    });
    if (!result.ok) return deny(503);
    const retry = await result.json();
    if (retry === 0) return deny(204);
    if (Number.isInteger(retry) && retry >= 1 && retry <= 60)
      return new Response(null, {status: 429, headers: {"Retry-After": String(retry), "Cache-Control":"no-store"}});
  } catch {
    return deny(503);
  }
  return deny(503);
});
