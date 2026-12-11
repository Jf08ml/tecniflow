import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { isServiceIcon, type Product, type Service } from "@/data/catalog";
import { db, schema } from "@/db";
import type { Store } from "@/db/schema";
import { site } from "@/lib/site";

/** Etiquetas de caché: el admin las invalida al guardar (updateTag). */
export const TAGS = { products: "productos", services: "servicios", settings: "ajustes" } as const;

export type StoreSettings = { hours: string; season: string; dropName: string };

/** Ajustes editables desde el panel. Sin fila guardada, el horario sale de site.ts. */
export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("days");

  const row = await db.query.storeSettings.findFirst({ where: eq(schema.storeSettings.id, "main") });
  return {
    hours: row?.hours || site.hours,
    season: row?.season ?? "",
    dropName: row?.dropName ?? "",
  };
}

/**
 * Productos visibles de una tienda, para las páginas públicas. Se prerenderizan
 * y se vuelven a generar cuando el admin cambia stock, precio o visibilidad.
 */
export async function getCatalog(store: Store): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");

  const rows = await db.query.products.findMany({
    where: and(eq(schema.products.store, store), eq(schema.products.visible, true)),
    orderBy: [asc(schema.products.createdAt)],
    with: {
      category: { columns: { slug: true } },
      variants: { columns: { stock: true, price: true } },
      images: { columns: { url: true, alt: true }, orderBy: [asc(schema.productImages.sortOrder)], limit: 1 },
    },
  });

  return rows.map((p) => {
    const prices = p.variants.map((v) => v.price ?? p.basePrice).filter((v): v is number => v !== null);
    const inStock = p.variants.some((v) => v.stock > 0);
    return {
      slug: p.slug,
      name: p.name,
      meta: p.meta,
      tag: inStock ? p.tag : "Agotado",
      price: prices.length ? Math.min(...prices) : p.basePrice,
      category: p.category.slug,
      image: p.images[0] ? { url: p.images[0].url, alt: p.images[0].alt || p.name } : null,
      inStock,
    };
  });
}

export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheTag(TAGS.services);
  cacheLife("days");

  const rows = await db
    .select()
    .from(schema.services)
    .where(eq(schema.services.visible, true))
    .orderBy(asc(schema.services.sortOrder), asc(schema.services.createdAt));

  return rows.map((s) => ({
    slug: s.slug,
    name: s.name,
    description: s.description,
    icon: isServiceIcon(s.icon) ? s.icon : "laptop",
    priceFrom: s.priceFrom,
    estimatedDays: s.estimatedDays,
  }));
}

export type ProductVariant = {
  id: string;
  label: string;
  size: string | null;
  color: string | null;
  price: number | null;
  stock: number;
  lowStock: boolean;
};

export type ProductDetail = {
  slug: string;
  store: Store;
  name: string;
  description: string;
  meta: string;
  tag: string | null;
  category: { slug: string; name: string };
  images: { url: string; alt: string }[];
  variants: ProductVariant[];
  seoTitle: string | null;
  seoDescription: string | null;
};

/** Ficha de un producto visible de la tienda indicada; null si no existe o está oculto. */
export async function getProduct(store: Store, slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");

  const p = await db.query.products.findFirst({
    where: and(eq(schema.products.slug, slug), eq(schema.products.store, store), eq(schema.products.visible, true)),
    with: {
      category: { columns: { slug: true, name: true } },
      variants: { orderBy: [asc(schema.variants.sortOrder), asc(schema.variants.label)] },
      images: { columns: { url: true, alt: true }, orderBy: [asc(schema.productImages.sortOrder)] },
    },
  });
  if (!p) return null;

  return {
    slug: p.slug,
    store: p.store,
    name: p.name,
    description: p.description,
    meta: p.meta,
    tag: p.tag,
    category: p.category,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt || p.name })),
    variants: p.variants.map((v) => ({
      id: v.id,
      label: v.label,
      size: v.size,
      color: v.color,
      price: v.price ?? p.basePrice,
      stock: v.stock,
      lowStock: v.stock > 0 && v.stock <= v.lowStockThreshold,
    })),
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
  };
}

/** Slugs de los productos visibles, para prerenderizar sus fichas. */
export async function getProductSlugs(store: Store): Promise<string[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");

  const rows = await db
    .select({ slug: schema.products.slug })
    .from(schema.products)
    .where(and(eq(schema.products.store, store), eq(schema.products.visible, true)));
  return rows.map((r) => r.slug);
}
