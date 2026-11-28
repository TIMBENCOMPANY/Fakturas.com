import type { MetadataRoute } from "next";
import { publicLanguages, publicPaths, publicPath, publicAlternates } from "@/lib/i18n/public-site";
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = publicLanguages.flatMap(lang => publicPaths.map(path => ({
    url: "https://fakturas.com" + publicPath(lang,path),
    alternates: {languages: publicAlternates(lang,path).languages},
  })));
  return [...pages, {url:"https://fakturas.com/generator"}];
}
