"use server";

import { updateTag } from "next/cache";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { TAGS } from "@/db/queries";
import type { Store } from "@/db/schema";
import { audit } from "@/lib/audit";
import { authorize, NotAllowedError } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof NotAllowedError) return { ok: false, error: error.message };
  console.error("[inventario]", error);
  return { ok: false, error: "Algo salió mal. Intenta de nuevo." };
}

async function storeOfVariant(variantId: string) {
  const [row] = await db
    .select({ store: schema.products.store, name: schema.products.name, label: schema.variants.label })
    .from(schema.variants)
    .innerJoin(schema.products, eq(schema.variants.productId, schema.products.id))
    .where(eq(schema.variants.id, variantId));
  return row;
}

/** Botones − / + de la tabla. Nunca baja de 0. */
export async function adjustStock(variantId: string, delta: 1 | -1): Promise<ActionResult<{ stock: number }>> {
  try {
    const target = await storeOfVariant(variantId);
    if (!target) return { ok: false, error: "El producto ya no existe." };
    const admin = await authorize({ area: target.store });

    const result = await db.transaction(async (tx) => {
      const [before] = await tx
        .select({ stock: schema.variants.stock })
        .from(schema.variants)
        .where(eq(schema.variants.id, variantId))
        .for("update");
      const [after] = await tx
        .update(schema.variants)
        .set({ stock: sql`greatest(0, ${schema.variants.stock} + ${delta})` })
        .where(eq(schema.variants.id, variantId))
        .returning({ stock: schema.variants.stock });
      if (before.stock !== after.stock) {
        await audit(
          admin,
          {
            summary: `cambió el stock de ${target.name} · ${target.label} de ${before.stock} a ${after.stock}`,
            entity: "variant",
            entityId: variantId,
            action: "stock",
            before,
            after,
          },
          tx,
        );
      }
      return after.stock;
    });

    updateTag(TAGS.products);
    return { ok: true, stock: result };
  } catch (error) {
    return fail(error);
  }
}

/* ───────────── Crear / editar producto ───────────── */

const money = z
  .string()
  .trim()
  .transform((v) => v.replace(/[^\d]/g, ""))
  .transform((v) => (v === "" ? null : Number(v)))
  .pipe(z.number().int().min(0).max(100_000_000).nullable());

const VariantInput = z.object({
  id: z.uuid().optional(),
  label: z.string().trim().min(1, "Cada variante necesita un nombre (p. ej. “M · Negro”)."),
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  sku: z.string().trim().max(40).optional(),
  price: z.number().int().min(0).nullable().optional(),
  stock: z.number().int().min(0, "El stock no puede ser negativo.").max(100_000),
});

const ProductInput = z.object({
  id: z.uuid().optional(),
  store: z.enum(["tech", "moda"]),
  categoryId: z.uuid("Elige una categoría."),
  name: z.string().trim().min(2, "Escribe el nombre del producto.").max(120),
  meta: z.string().trim().max(120),
  description: z.string().trim().max(4000),
  basePrice: money,
  tag: z.string().trim().max(30),
  visible: z.boolean(),
  featured: z.boolean(),
  variants: z.array(VariantInput).min(1, "Agrega al menos una variante."),
  removeImageIds: z.array(z.uuid()),
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const BUCKET = "productos";

export type SaveProductState = { status: "idle" } | { status: "error"; error: string } | { status: "ok"; id: string };

function skuPrefix(store: Store) {
  return store === "tech" ? "TF-TC" : "TF-WR";
}

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || "producto";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const clash = await db
      .select({ id: schema.products.id })
      .from(schema.products)
      .where(excludeId ? and(eq(schema.products.slug, candidate), ne(schema.products.id, excludeId)) : eq(schema.products.slug, candidate));
    if (clash.length === 0) return candidate;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function saveProduct(_prev: SaveProductState, formData: FormData): Promise<SaveProductState> {
  let parsedVariants: unknown;
  let removeImageIds: unknown;
  try {
    parsedVariants = JSON.parse(String(formData.get("variants") ?? "[]"));
    removeImageIds = JSON.parse(String(formData.get("removeImageIds") ?? "[]"));
  } catch {
    return { status: "error", error: "Los datos del formulario llegaron incompletos." };
  }

  const parsed = ProductInput.safeParse({
    id: formData.get("id") || undefined,
    store: formData.get("store"),
    categoryId: formData.get("categoryId"),
    name: formData.get("name") ?? "",
    meta: formData.get("meta") ?? "",
    description: formData.get("description") ?? "",
    basePrice: formData.get("basePrice") ?? "",
    tag: formData.get("tag") ?? "",
    visible: formData.get("visible") === "on",
    featured: formData.get("featured") === "on",
    variants: parsedVariants,
    removeImageIds,
  });
  if (!parsed.success) return { status: "error", error: parsed.error.issues[0].message };
  const input = parsed.data;

  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  for (const f of files) {
    if (!f.type.startsWith("image/")) return { status: "error", error: `“${f.name}” no es una imagen.` };
    if (f.size > MAX_IMAGE_BYTES) return { status: "error", error: `“${f.name}” pesa más de 5 MB.` };
  }

  try {
    const admin = await authorize({ area: input.store });

    // La categoría debe ser de la misma tienda.
    const category = await db.query.categories.findFirst({ where: eq(schema.categories.id, input.categoryId) });
    if (!category || category.store !== input.store) return { status: "error", error: "Elige una categoría de esta tienda." };

    // Al editar, el producto no puede cambiar de tienda ni ser de un área ajena.
    const existing = input.id ? await db.query.products.findFirst({ where: eq(schema.products.id, input.id), with: { variants: true } }) : null;
    if (input.id && !existing) return { status: "error", error: "El producto ya no existe." };
    if (existing && existing.store !== input.store) throw new NotAllowedError();

    const slug = existing && existing.name === input.name ? existing.slug : await uniqueSlug(input.name, input.id);
    const values = {
      store: input.store,
      categoryId: input.categoryId,
      name: input.name,
      slug,
      meta: input.meta,
      description: input.description,
      basePrice: input.basePrice,
      tag: input.tag || null,
      visible: input.visible,
      featured: input.featured,
    };

    const productId = await db.transaction(async (tx) => {
      let id: string;
      if (existing) {
        await tx.update(schema.products).set(values).where(eq(schema.products.id, existing.id));
        id = existing.id;
      } else {
        const [row] = await tx.insert(schema.products).values(values).returning({ id: schema.products.id });
        id = row.id;
      }

      // Variantes: se actualizan las que vienen con id, se crean las nuevas y se borran las que se quitaron.
      const keepIds = input.variants.map((v) => v.id).filter((v): v is string => !!v);
      const ownIds = new Set(existing?.variants.map((v) => v.id) ?? []);
      if (keepIds.some((v) => !ownIds.has(v))) throw new NotAllowedError();
      const toDelete = [...ownIds].filter((v) => !keepIds.includes(v));
      if (toDelete.length) await tx.delete(schema.variants).where(inArray(schema.variants.id, toDelete));

      for (const [i, v] of input.variants.entries()) {
        const row = {
          productId: id,
          label: v.label,
          size: v.size || null,
          color: v.color || null,
          sku: v.sku || `${skuPrefix(input.store)}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          price: v.price ?? null,
          stock: v.stock,
          sortOrder: i,
        };
        if (v.id) await tx.update(schema.variants).set(row).where(eq(schema.variants.id, v.id));
        else await tx.insert(schema.variants).values(row);
      }

      await audit(
        admin,
        {
          summary: existing ? `editó el producto ${input.name}` : `creó el producto ${input.name}`,
          entity: "product",
          entityId: id,
          action: existing ? "editar" : "crear",
          before: existing ? { ...existing, variants: existing.variants.map((v) => ({ label: v.label, stock: v.stock, price: v.price })) } : null,
          after: { ...values, variants: input.variants.map((v) => ({ label: v.label, stock: v.stock, price: v.price })) },
        },
        tx,
      );
      return id;
    });

    await syncImages(productId, input.name, files, input.removeImageIds);
    updateTag(TAGS.products);
    return { status: "ok", id: productId };
  } catch (error) {
    const r = fail(error);
    const unique = String((error as { cause?: { code?: string } })?.cause?.code ?? (error as { code?: string })?.code) === "23505";
    return { status: "error", error: unique ? "Ese código (SKU) ya existe. Usa otro." : r.error };
  }
}

/** Sube fotos nuevas a Supabase Storage y borra las que se quitaron. */
async function syncImages(productId: string, name: string, files: File[], removeIds: string[]) {
  const storage = createAdminClient().storage.from(BUCKET);

  if (removeIds.length) {
    const removed = await db
      .delete(schema.productImages)
      .where(and(eq(schema.productImages.productId, productId), inArray(schema.productImages.id, removeIds)))
      .returning({ path: schema.productImages.path });
    if (removed.length) await storage.remove(removed.map((r) => r.path));
  }

  if (!files.length) return;
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.productImages)
    .where(eq(schema.productImages.productId, productId));

  for (const [i, file] of files.entries()) {
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${productId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(`No se pudo subir ${file.name}: ${error.message}`);
    const { data } = storage.getPublicUrl(path);
    await db.insert(schema.productImages).values({ productId, path, url: data.publicUrl, alt: name, sortOrder: count + i });
  }
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  try {
    const product = await db.query.products.findFirst({ where: eq(schema.products.id, productId), with: { images: true } });
    if (!product) return { ok: false, error: "El producto ya no existe." };
    const admin = await authorize({ area: product.store });

    await db.transaction(async (tx) => {
      await tx.delete(schema.products).where(eq(schema.products.id, productId));
      await audit(admin, { summary: `eliminó el producto ${product.name}`, entity: "product", entityId: productId, action: "eliminar", before: product }, tx);
    });
    if (product.images.length) await createAdminClient().storage.from(BUCKET).remove(product.images.map((i) => i.path));

    updateTag(TAGS.products);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
