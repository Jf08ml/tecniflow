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
