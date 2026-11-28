import type { MetadataRoute } from "next";
import { templates } from "../lib/documents/templates";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/pricing", "/privacy",
    "/generator",
    "/templates",
    ...templates.map((t) => `/templates/${t.id}`),
  ].map((path) => ({ url: new URL(path, "https://fakturas.com").href }));
}
