import type { MetadataRoute } from "next";
import { publicLanguages, publicPaths, publicPath, publicAlternates, productPath } from "@/lib/i18n/public-site";
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = publicLanguages.flatMap(lang => publicPaths.map(path => ({
    url: "https://fakturas.com" + publicPath(lang,path),
    alternates: {languages: publicAlternates(lang,path).languages},
  })));
  const generators = Object.fromEntries(publicLanguages.map(lang => [
    lang, "https://fakturas.com" + productPath(lang, "/generator"),
  ]));
  return [
    ...pages,
    ...publicLanguages.map(lang => ({
      url: generators[lang],
      alternates: { languages: { ...generators, "x-default": generators.en } },
    })),
  ];
}
