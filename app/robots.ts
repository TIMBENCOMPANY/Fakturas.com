import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview")
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/$",
        "/sitemap.xml$",
        "/pricing$", "/privacy$",
        "/generator$",
        "/templates",
        "/_next/static/",
        "/_next/image",
        "/brand/",
      ],
      disallow: "/",
    },
    sitemap: "https://fakturas.com/sitemap.xml",
  };
}
