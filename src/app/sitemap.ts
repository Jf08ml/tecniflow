import type { MetadataRoute } from "next";
import { modaCategories, productHref, techCategories } from "@/data/catalog";
import { getProductSlugs } from "@/db/queries";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [techSlugs, modaSlugs] = await Promise.all([getProductSlugs("tech"), getProductSlugs("moda")]);
  const paths = [
    "/",
    "/tecnologia",
    "/tecnologia/tienda",
    ...techCategories.map((c) => `/tecnologia/tienda?categoria=${c.slug}`),
    ...techSlugs.map((s) => productHref("tech", s)),
    "/tecnologia/agendar",
    "/tecnologia/seguimiento",
    "/moda",
    ...modaCategories.map((c) => `/moda/${c.slug}`),
    ...modaSlugs.map((s) => productHref("moda", s)),
  ];
  return paths.map((p) => ({ url: `${site.url}${p}`, lastModified: now }));
}
