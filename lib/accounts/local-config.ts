function loopbackOrigin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" && url.hostname === "127.0.0.1" && value === url.origin
      ? url.origin : null;
  } catch {
    return null;
  }
}

export function localAccountProfile(env = process.env) {
  if (env.FAKTURAS_LOCAL_ACCOUNTS !== "1" || env.VERCEL || env.VERCEL_ENV) return null;
  const origin = loopbackOrigin(env.FAKTURAS_ACCOUNT_ORIGIN);
  const auth = loopbackOrigin(env.FAKTURAS_AUTH_URL);
  const key = env.FAKTURAS_AUTH_PUBLISHABLE_KEY;
  if (!origin || !auth || !key) return null;
  return { origin, auth, key };
}

export function localAccountConfig(host: string | null, env = process.env) {
  const profile = localAccountProfile(env);
  return profile && host === new URL(profile.origin).host ? profile : null;
}
