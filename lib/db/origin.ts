export function authenticationOrigin() {
  const raw = process.env.AUTH_SITE_ORIGIN ??
    (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : process.env.NODE_ENV === "development" ? "http://localhost:3000" : undefined);
  if (!raw) return undefined;
  const url = new URL(raw);
  const local = ["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      (url.protocol !== "https:" && !(local && url.protocol === "http:"))) {
    throw new Error("Invalid authentication origin.");
  }
  return url.origin;
}

