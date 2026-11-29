import { pathToFileURL } from "node:url";

const betaRef = "kpakzksduzbqkykhcwyu";
const optionalProviders = ["RESEND_ENABLED", "OPENAI_DRAFTS_ENABLED", "PADDLE_BILLING_ENABLED", "STRIPE_BILLING_ENABLED"];

export function productionPreflight(env, approvedProject) {
  const issues = [];
  if (env.AUTH_SITE_ORIGIN !== "https://fakturas.com")
    issues.push("Set AUTH_SITE_ORIGIN to the canonical HTTPS production origin.");
  if (!/^[a-z0-9]{20}$/.test(approvedProject ?? "") || approvedProject === betaRef)
    issues.push("Supply the independently verified production Supabase project reference.");
  else if (env.NEXT_PUBLIC_SUPABASE_URL !== "https://" + approvedProject + ".supabase.co")
    issues.push("The configured database endpoint must match the approved production project.");
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""))
    issues.push("Configure the production project's publishable key for the public client.");
  if (!/^[a-f0-9]{64}$/i.test(env.PDF_RATE_LIMIT_SECRET ?? ""))
    issues.push("Configure the server-only PDF quota credential for this environment.");
  for (const name of optionalProviders) {
    if (env[name] !== undefined && env[name] !== "false")
      issues.push(name + " must be absent or false for this launch configuration.");
  }
  for (const [name, value] of Object.entries(env)) {
    if (name.startsWith("NEXT_PUBLIC_") && value &&
        (/SECRET|SERVICE_ROLE|PASSWORD|PRIVATE|RESEND|OPENAI|STRIPE|PADDLE/i.test(name) || /^sb_secret_/.test(value)))
      issues.push("Remove the sensitive public environment variable " + name + ".");
  }
  return issues;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const buildCheck = process.argv[2] === "--vercel-build";
  if (buildCheck && process.env.VERCEL_ENV !== "production") process.exit(0);
  const issues = productionPreflight(process.env, buildCheck ? process.env.FAKTURAS_PRODUCTION_PROJECT_REF : process.argv[2]);
  for (const issue of issues) console.error(issue);
  process.exitCode = issues.length ? 1 : 0;
  if (!issues.length) console.log("Offline production configuration checks passed.");
}
