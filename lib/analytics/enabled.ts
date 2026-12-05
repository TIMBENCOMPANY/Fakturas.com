export function publicAnalyticsEnabled() {
  return process.env.FAKTURAS_PUBLIC_ANALYTICS_ENABLED === "true" && process.env.VERCEL_ENV !== "preview";
}
