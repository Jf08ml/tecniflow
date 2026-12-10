import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Area } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { canManage, isSuperadmin, type Admin } from "./permissions";
import { SECOND_FACTOR_COOKIE, verify, type SecondFactor } from "./signed-cookie";

/**
 * Usuario del panel, o null. Exige las tres cosas:
 * sesión válida de Supabase, el segundo paso (código por correo) hecho en este
 * navegador, y un perfil en la tabla profiles.
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  // Supabase y la cookie firmada comparan vencimientos con Date.now(): eso debe
  // correr en cada petición, no en el prerender (con Partial Prefetching las
  // cookies sí están disponibles al prerenderizar, así que no basta con leerlas).
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const factor = await verify<SecondFactor>((await cookies()).get(SECOND_FACTOR_COOKIE)?.value);
  if (!factor || factor.uid !== user.id) return null;

  return loadAdmin(user.id);
});

/** Perfil + áreas de un usuario, o null si no tiene perfil en el panel. */
export async function loadAdmin(userId: string): Promise<Admin | null> {
  const profile = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, userId) });
  if (!profile) return null;
  const scopes = await db
    .select({ area: schema.userScopes.area })
    .from(schema.userScopes)
    .where(eq(schema.userScopes.userId, userId));

  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    role: profile.role,
    areas: scopes.map((s) => s.area),
  };
}

/* Para páginas: si no hay acceso, redirige. */

export async function requireAdminPage(area?: Area) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (area && !canManage(admin, area)) redirect("/admin");
  return admin;
}

export async function requireSuperadminPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (!isSuperadmin(admin)) redirect("/admin");
  return admin;
}

/* Para Server Actions: se vuelve a revisar en cada acción; ocultar un botón no basta. */

export class NotAllowedError extends Error {
  constructor(message = "No tienes permiso para hacer esto.") {
    super(message);
  }
}

export async function authorize(check?: { area?: Area; superadmin?: boolean }) {
  const admin = await getAdmin();
  if (!admin) throw new NotAllowedError("Tu sesión terminó. Vuelve a iniciar sesión.");
  if (check?.superadmin && !isSuperadmin(admin)) throw new NotAllowedError();
  if (check?.area && !canManage(admin, check.area)) throw new NotAllowedError();
  return admin;
}
