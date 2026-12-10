import type { MetadataRoute } from "next";
import { modaCategories, techCategories } from "@/data/catalog";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const paths = [
    "/",
    "/tecnologia",
    "/tecnologia/tienda",
    ...techCategories.map((c) => `/tecnologia/tienda?categoria=${c.slug}`),
    "/tecnologia/agendar",
    "/tecnologia/seguimiento",
    "/moda",
    ...modaCategories.map((c) => `/moda/${c.slug}`),
  ];
  return paths.map((p) => ({ url: `${site.url}${p}`, lastModified: now }));
}
