/**
 * Categorías fijas de cada tienda (también se guardan en la tabla categories)
 * y tipos que usan las páginas públicas. Los productos y servicios vienen de
 * la base de datos: ver src/db/queries.ts.
 */

export type TechCategory = "accesorios" | "repuestos";
export type ModaCategory = "hoodies" | "camisetas" | "joggers" | "gorras";

export type Product = {
  slug: string;
  name: string;
  meta: string;
  tag: string | null;
  price: number | null; // null = precio por definir
  category: string;
  image: { url: string; alt: string } | null;
  inStock: boolean;
};

export const techCategories: { slug: TechCategory; name: string }[] = [
  { slug: "accesorios", name: "Accesorios" },
  { slug: "repuestos", name: "Repuestos" },
];

export const modaCategories: { slug: ModaCategory; name: string }[] = [
  { slug: "hoodies", name: "Hoodies" },
  { slug: "camisetas", name: "Camisetas" },
  { slug: "joggers", name: "Joggers" },
  { slug: "gorras", name: "Gorras" },
];

export const serviceIcons = ["laptop", "gamepad", "cog", "code"] as const;
export type ServiceIcon = (typeof serviceIcons)[number];

export type Service = {
  slug: string;
  name: string;
  description: string;
  icon: ServiceIcon;
  priceFrom: number | null;
  estimatedDays: string | null;
};

export function formatPrice(price: number | null) {
  if (price === null) return "[PRECIO]";
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(price);
}

/** Ruta de la ficha de un producto según su tienda. */
export function productHref(store: "tech" | "moda", slug: string) {
  return store === "tech" ? `/tecnologia/tienda/${slug}` : `/moda/producto/${slug}`;
}

export function isModaCategory(value: string): value is ModaCategory {
  return modaCategories.some((c) => c.slug === value);
}

export function isTechCategory(value: string): value is TechCategory {
  return techCategories.some((c) => c.slug === value);
}

export function isServiceIcon(value: string): value is ServiceIcon {
  return (serviceIcons as readonly string[]).includes(value);
}
