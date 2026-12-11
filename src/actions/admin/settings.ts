"use server";

import { updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { TAGS } from "@/db/queries";
import { audit } from "@/lib/audit";
import type { Admin } from "@/lib/auth/permissions";
import { authorize, NotAllowedError } from "@/lib/auth/session";

export type SettingsState = { status: "idle" } | { status: "error"; error: string } | { status: "ok" };

type Fields = Partial<{ hours: string; season: string; dropName: string }>;

function errorMessage(error: unknown) {
  if (error instanceof NotAllowedError) return error.message;
  console.error("[ajustes]", error);
  return "Algo salió mal. Intenta de nuevo.";
}

/** Guarda solo los campos dados (la fila "main" se crea la primera vez) y deja rastro en el historial. */
async function save(admin: Admin, fields: Fields, summary: string): Promise<SettingsState> {
  const [before] = await db.select().from(schema.storeSettings).where(eq(schema.storeSettings.id, "main"));
  const keys = Object.keys(fields) as (keyof Fields)[];
  const changed = keys.filter((k) => (before?.[k] ?? "") !== fields[k]);
  if (changed.length === 0) return { status: "ok" };

  await db
    .insert(schema.storeSettings)
    .values({ id: "main", ...fields })
    .onConflictDoUpdate({ target: schema.storeSettings.id, set: fields });
  await audit(admin, {
    summary,
    entity: "settings",
    entityId: "main",
    action: "editar",
    before: Object.fromEntries(changed.map((k) => [k, before?.[k] ?? ""])),
    after: Object.fromEntries(changed.map((k) => [k, fields[k]])),
  });
  updateTag(TAGS.settings);
  return { status: "ok" };
}

const text = (max: number, label: string) => z.string().trim().max(max, `${label}: máximo ${max} caracteres.`);

const ModaInput = z.object({ season: text(40, "Temporada"), dropName: text(30, "Nombre del drop") });

/** Temporada y drop de la portada de Moda: área Moda o Superadmin. */
export async function saveModaSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = ModaInput.safeParse({ season: formData.get("season") ?? "", dropName: formData.get("dropName") ?? "" });
  if (!parsed.success) return { status: "error", error: parsed.error.issues[0].message };
  try {
    const admin = await authorize({ area: "moda" });
    return await save(admin, parsed.data, "editó la temporada y el drop de Moda");
  } catch (error) {
    return { status: "error", error: errorMessage(error) };
  }
}

const BusinessInput = z.object({ hours: text(80, "Horario") });

/** Datos del negocio (horario): solo Superadmin. */
export async function saveBusinessSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = BusinessInput.safeParse({ hours: formData.get("hours") ?? "" });
  if (!parsed.success) return { status: "error", error: parsed.error.issues[0].message };
  try {
    const admin = await authorize({ superadmin: true });
    return await save(admin, parsed.data, "editó el horario de atención");
  } catch (error) {
    return { status: "error", error: errorMessage(error) };
  }
}
