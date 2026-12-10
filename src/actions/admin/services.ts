"use server";

import { updateTag } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { serviceIcons } from "@/data/catalog";
import { db, schema } from "@/db";
import { TAGS } from "@/db/queries";
import { audit } from "@/lib/audit";
import { authorize, NotAllowedError } from "@/lib/auth/session";
import { slugify } from "@/lib/slug";

function errorMessage(error: unknown) {
  if (error instanceof NotAllowedError) return error.message;
  console.error("[servicios]", error);
  return "Algo salió mal. Intenta de nuevo.";
}

/** Interruptor "Visible en la web". */
export async function setServiceVisible(id: string, visible: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const admin = await authorize({ area: "servicios" });
    const [row] = await db.update(schema.services).set({ visible }).where(eq(schema.services.id, id)).returning();
    if (!row) return { ok: false, error: "El servicio ya no existe." };
    await audit(admin, {
      summary: `${visible ? "mostró" : "ocultó"} el servicio ${row.name} en la web`,
      entity: "service",
      entityId: id,
      action: "visibilidad",
      after: { visible },
    });
    updateTag(TAGS.services);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

const ServiceInput = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Escribe el nombre del servicio.").max(80),
  description: z.string().trim().max(300),
  priceFrom: z
    .string()
    .transform((v) => v.replace(/[^\d]/g, ""))
    .transform((v) => (v === "" ? null : Number(v))),
  estimatedDays: z.string().trim().max(40),
  icon: z.enum(serviceIcons),
  visible: z.boolean(),
});

export type SaveServiceState = { status: "idle" } | { status: "error"; error: string } | { status: "ok" };

export async function saveService(_prev: SaveServiceState, formData: FormData): Promise<SaveServiceState> {
  const parsed = ServiceInput.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? "",
    priceFrom: formData.get("priceFrom") ?? "",
    estimatedDays: formData.get("estimatedDays") ?? "",
    icon: formData.get("icon"),
    visible: formData.get("visible") === "on",
  });
  if (!parsed.success) return { status: "error", error: parsed.error.issues[0].message };
  const { id, ...input } = parsed.data;

  try {
    const admin = await authorize({ area: "servicios" });
    const base = slugify(input.name) || "servicio";
    const clash = await db
      .select({ id: schema.services.id })
      .from(schema.services)
      .where(id ? and(eq(schema.services.slug, base), ne(schema.services.id, id)) : eq(schema.services.slug, base));
    const slug = clash.length ? `${base}-${crypto.randomUUID().slice(0, 4)}` : base;
    const values = { ...input, slug, estimatedDays: input.estimatedDays || null };

    if (id) {
      const [before] = await db.select().from(schema.services).where(eq(schema.services.id, id));
      if (!before) return { status: "error", error: "El servicio ya no existe." };
      await db.update(schema.services).set(values).where(eq(schema.services.id, id));
      await audit(admin, { summary: `editó el servicio ${input.name}`, entity: "service", entityId: id, action: "editar", before, after: values });
    } else {
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${schema.services.sortOrder}), 0)::int` }).from(schema.services);
      const [row] = await db
        .insert(schema.services)
        .values({ ...values, sortOrder: max + 1 })
        .returning({ id: schema.services.id });
      await audit(admin, { summary: `creó el servicio ${input.name}`, entity: "service", entityId: row.id, action: "crear", after: values });
    }
    updateTag(TAGS.services);
    return { status: "ok" };
  } catch (error) {
    return { status: "error", error: errorMessage(error) };
  }
}

export async function deleteService(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const admin = await authorize({ area: "servicios" });
    const [row] = await db.delete(schema.services).where(eq(schema.services.id, id)).returning();
    if (!row) return { ok: false, error: "El servicio ya no existe." };
    await audit(admin, { summary: `eliminó el servicio ${row.name}`, entity: "service", entityId: id, action: "eliminar", before: row });
    updateTag(TAGS.services);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
