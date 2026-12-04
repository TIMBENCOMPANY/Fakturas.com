import type { NextConfig } from "next";

const privatePaths = [
  "/onboarding",
  "/login",
  "/auth/:path*",
  "/api/:path*",
  "/workspace/:path*",
  "/share/:path*",
  "/verify/:path*",
];
const config: NextConfig = {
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
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; connect-src 'self'",
          },
        ],
      },
      { source: "/api/document-pdf", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source:"/verify/:path*",headers:[{key:"Referrer-Policy",value:"no-referrer"},{key:"Cache-Control",value:"private, no-store"}] },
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
