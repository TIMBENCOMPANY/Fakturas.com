import { pathToFileURL } from "node:url";

const betaRef = "kpakzksduzbqkykhcwyu";
const optionalProviders = ["RESEND_ENABLED", "OPENAI_DRAFTS_ENABLED", "PADDLE_BILLING_ENABLED", "STRIPE_BILLING_ENABLED"];

export function productionPreflight(env, approvedProject) {
  const issues = [];
  if (!/^[a-z0-9]{20}$/.test(approvedProject ?? "") || approvedProject === betaRef)
    issues.push("Supply the independently verified production quota project reference.");
  if (approvedProject !== env.FAKTURAS_PRODUCTION_PROJECT_REF)
    issues.push("Configured quota project must match the approved reference.");
  for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_BILLING_SECRET_KEY",
    "SUPABASE_SECRET_KEY", "RESEND_API_KEY", "OPENAI_API_KEY", "STRIPE_READ_KEY", "PADDLE_READ_KEY"]) {
    if (env[name]) issues.push("Remove " + name + " from the tools-only production environment.");
  }
  return issues.concat(freeLaunchIssues(env));
}

function freeLaunchIssues(env) {
  const issues = [];
  if (env.FAKTURAS_LOCAL_ACCOUNTS === "1" || env.FAKTURAS_ACCOUNT_ORIGIN ||
      env.FAKTURAS_AUTH_URL || env.FAKTURAS_AUTH_PUBLISHABLE_KEY) {
    issues.push("Remove the disposable account profile from the hosted build environment.");
  }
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
  const preview = buildCheck && process.env.VERCEL_ENV === "preview";
  if (buildCheck && !preview && process.env.VERCEL_ENV !== "production") process.exit(0);
  const issues = preview ? freeLaunchIssues(process.env)
    : productionPreflight(process.env, buildCheck ? process.env.FAKTURAS_PRODUCTION_PROJECT_REF : process.argv[2]);
  for (const issue of issues) console.error(issue);
  process.exitCode = issues.length ? 1 : 0;
  if (!issues.length) console.log("Free-launch environment checks passed.");
}
