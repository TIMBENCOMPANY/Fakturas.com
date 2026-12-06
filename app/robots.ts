import type { MetadataRoute } from "next";
import {publicLanguages, publicPath, publicPaths, productPath} from "@/lib/i18n/public-site";
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview")
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: [
        ...publicLanguages.flatMap(lang => publicPaths.map(path => publicPath(lang,path) + "$")),
        "/sitemap.xml$",
        ...publicLanguages.map(lang => productPath(lang, "/generator") + "$"),
        "/_next/static/",
        "/_next/image",
        "/brand/",
        "/templates/samples/",
      ],
      disallow: "/",
    },
    sitemap: "https://fakturas.com/sitemap.xml",
  };
}
