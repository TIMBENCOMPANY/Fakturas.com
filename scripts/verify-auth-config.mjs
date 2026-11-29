// GET-only provider check. Never print the configuration response or credentials.
import { pathToFileURL } from "node:url";

export function checkRedirects(config, origin) {
  const redirects = typeof config.uri_allow_list === "string"
    ? config.uri_allow_list.split(",").map(value => value.trim()).filter(Boolean) : [];
  if (config.site_url !== origin || redirects.length !== 1 || redirects[0] !== origin + "/auth/confirm")
    throw new Error("The Auth Site URL and sole allowed callback must match the approved origin.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const preview = process.argv[2] === "--preview";
  const beta = "kpakzksduzbqkykhcwyu";
  const project = preview ? beta : process.env.FAKTURAS_PRODUCTION_PROJECT_REF;
  const origin = preview ? "https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app" : "https://fakturas.com";
  try {
    if (!project || !/^[a-z0-9]{20}$/.test(project) || (!preview && project === beta))
      throw new Error("A separate, approved production Supabase project is required.");
    if (!process.env.SUPABASE_ACCESS_TOKEN) throw new Error("Inject read-only Auth configuration access for this operator check.");
    const response = await fetch("https://api.supabase.com/v1/projects/" + project + "/config/auth", {
      headers: { Authorization: "Bearer " + process.env.SUPABASE_ACCESS_TOKEN },
      redirect: "error", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Auth configuration read failed with HTTP " + response.status + ".");
    checkRedirects(await response.json(), origin);
    console.log("Persisted Auth Site URL and exact callback verified.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Auth configuration read failed.");
    process.exitCode = 1;
  }
}
