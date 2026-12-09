import type { NextConfig } from "next";
import { localAccountProfile } from "./lib/accounts/local-config";

const privatePaths = [
  "/onboarding",
  "/login",
  "/auth/:path*",
  "/api/:path*",
  "/workspace/:path*",
  "/share/:path*",
];
const config: NextConfig = {
  pageExtensions: localAccountProfile() ? ["local.tsx", "local.ts", "tsx", "ts", "jsx", "js"] : ["tsx", "ts", "jsx", "js"],
  async rewrites() {
    if (!localAccountProfile()) return [];
    return {
      beforeFiles: [
        { source: "/account/:view(create|sign-in)", destination: "/account/local/:view?lang=en" },
        { source: "/:lang(fr|es|ar|de)/account/:view(create|sign-in)", destination: "/account/local/:view?lang=:lang" },
      ],
      afterFiles: [], fallback: [],
    };
  },
  poweredByHeader: false,
  experimental: { inlineCss: true },
  outputFileTracingIncludes: {
    "/*": ["./assets/pdf/**/*", "./public/brand/fakturas-mark.png"],
  },
  async headers() {
    const protectedPaths =
      process.env.VERCEL_ENV === "preview" ? ["/:path*"] : privatePaths;
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },

        ],
      },
      {
        // The isolated measurement frame sets its own restrictive policy.
        source: "/:path((?!metrics-frame$).*)",
        headers: [{key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; connect-src 'self'"}],
      },
      { source: "/api/document-pdf", headers: [{ key: "Cache-Control", value: "no-store" }] },
      ...protectedPaths.map((source) => ({
        source,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      })),
    ];
  },
};
export default config;
