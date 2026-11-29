export function authenticationOrigin() {
  if (process.env.VERCEL_ENV === "production" && process.env.AUTH_SITE_ORIGIN !== "https://fakturas.com")
    throw new Error("Production authentication requires the canonical origin.");
  if (process.env.VERCEL_ENV === "preview" && process.env.AUTH_SITE_ORIGIN &&
      process.env.AUTH_SITE_ORIGIN !== "https://" + process.env.VERCEL_BRANCH_URL)
    throw new Error("Preview authentication requires the branch origin.");
  const vercelHost =
    process.env.VERCEL_ENV === "preview"
      ? process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL;
  const raw =
    process.env.AUTH_SITE_ORIGIN ||
    (vercelHost
      ? "https://" + vercelHost
      : process.env.NODE_ENV === "development"
        ? "http://localhost:3000"
        : undefined);
  if (!raw) return undefined;
  const url = new URL(raw);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (url.protocol !== "https:" && !(local && url.protocol === "http:"))
  ) {
    throw new Error("Invalid authentication origin.");
  }
  return url.origin;
}
