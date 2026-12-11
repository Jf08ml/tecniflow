import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Store } from "@/db/schema";

/** Consultas del panel: siempre en tiempo real (sin caché) y llamadas después de revisar permisos. */

export async function getInventory(stores: Store[]) {
  if (stores.length === 0) return [];
  return db.query.products.findMany({
    where: inArray(schema.products.store, stores),
    orderBy: [asc(schema.products.name)],
    with: {
      category: { columns: { id: true, name: true, slug: true } },
      variants: { orderBy: [asc(schema.variants.sortOrder), asc(schema.variants.label)] },
      images: { orderBy: [asc(schema.productImages.sortOrder)] },
    },
  });
}

export type InventoryProduct = Awaited<ReturnType<typeof getInventory>>[number];

export async function getCategories(stores: Store[]) {
  if (stores.length === 0) return [];
  return db
    .select()
    .from(schema.categories)
    .where(inArray(schema.categories.store, stores))
    .orderBy(asc(schema.categories.sortOrder));
}

export type CategoryRow = Awaited<ReturnType<typeof getCategories>>[number];

/** Ajustes tal como están guardados (vacíos si nunca se guardaron). */
export async function getAdminSettings() {
  const row = await db.query.storeSettings.findFirst({ where: eq(schema.storeSettings.id, "main") });
  return { hours: row?.hours ?? "", season: row?.season ?? "", dropName: row?.dropName ?? "" };
}

export async function getAdminServices() {
  return db.select().from(schema.services).orderBy(asc(schema.services.sortOrder), asc(schema.services.createdAt));
}

export type ServiceRow = Awaited<ReturnType<typeof getAdminServices>>[number];

export async function getTeam() {
  return db.query.profiles.findMany({
    orderBy: [asc(schema.profiles.createdAt)],
    with: { scopes: true },
  });
}

export type TeamMember = Awaited<ReturnType<typeof getTeam>>[number];

export async function getAuditLog(limit = 30) {
  return db.query.auditLog.findMany({
    orderBy: [desc(schema.auditLog.createdAt)],
    limit,
    with: { user: { columns: { name: true } } },
  });
}
