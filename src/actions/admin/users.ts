"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Area, Role } from "@/db/schema";
import { audit } from "@/lib/audit";
import { areaLabels } from "@/lib/auth/permissions";
import { authorize, NotAllowedError } from "@/lib/auth/session";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

function errorMessage(error: unknown) {
  if (error instanceof NotAllowedError) return error.message;
  console.error("[usuarios]", error);
  return "Algo salió mal. Intenta de nuevo.";
}

const roleLabel: Record<Role, string> = { superadmin: "Superadmin", admin: "Admin" };

const InviteInput = z.object({
  email: z.email("Escribe un correo válido.").transform((v) => v.toLowerCase()),
  name: z.string().trim().min(2, "Escribe el nombre de la persona.").max(80),
  role: z.enum(["admin", "superadmin"]),
  areas: z.array(z.enum(["tech", "moda", "servicios"])),
});

export type InviteState = { status: "idle" } | { status: "error"; error: string } | { status: "ok"; email: string };

/** Las cuentas solo se crean por invitación: Supabase envía el correo para crear la contraseña. */
export async function inviteUser(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const parsed = InviteInput.safeParse({
    email: formData.get("email") ?? "",
    name: formData.get("name") ?? "",
    role: formData.get("role"),
    areas: formData.getAll("areas"),
  });
  if (!parsed.success) return { status: "error", error: parsed.error.issues[0].message };
  const input = parsed.data;

  try {
    const admin = await authorize({ superadmin: true });
    const { data, error } = await createAdminClient().auth.admin.inviteUserByEmail(input.email, {
      redirectTo: `${site.url}/auth/confirm?next=/admin/nueva-clave`,
      data: { name: input.name },
    });
    if (error || !data.user) {
      if (error?.status === 422 || /already|registered|exists/i.test(error?.message ?? "")) {
        return { status: "error", error: "Ese correo ya tiene una cuenta." };
      }
      console.error("[usuarios] invitación", error?.message);
      return { status: "error", error: "No pudimos enviar la invitación. Revisa la configuración de correo de Supabase." };
    }

    const userId = data.user.id;
    const save = db.transaction(async (tx) => {
      await tx.insert(schema.profiles).values({ id: userId, name: input.name, email: input.email, role: input.role });
      if (input.role === "admin" && input.areas.length) {
        await tx.insert(schema.userScopes).values(input.areas.map((area) => ({ userId, area })));
      }
      await audit(
        admin,
        {
          summary: `invitó a ${input.name} como ${roleLabel[input.role]}`,
          entity: "user",
          entityId: userId,
          action: "invitar",
          after: { email: input.email, role: input.role, areas: input.areas },
        },
        tx,
      );
    });
    try {
      await save;
    } catch (error) {
      // Sin perfil la cuenta no sirve: se borra para poder invitar de nuevo.
      await createAdminClient().auth.admin.deleteUser(userId);
      throw error;
    }
    revalidatePath("/admin/usuarios");
    return { status: "ok", email: input.email };
  } catch (error) {
    return { status: "error", error: errorMessage(error) };
  }
}

async function targetProfile(userId: string, actingId: string) {
  if (userId === actingId) throw new NotAllowedError("No puedes cambiar tu propio acceso. Pídeselo a otro Superadmin.");
  const profile = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, userId) });
  if (!profile) throw new NotAllowedError("Ese usuario ya no existe.");
  return profile;
}

export async function setRole(userId: string, role: Role): Promise<Result> {
  try {
    const admin = await authorize({ superadmin: true });
    const profile = await targetProfile(userId, admin.id);
    if (profile.role === role) return { ok: true };
    await db.update(schema.profiles).set({ role }).where(eq(schema.profiles.id, userId));
    await audit(admin, {
      summary: `cambió el rol de ${profile.name} a ${roleLabel[role]}`,
      entity: "user",
      entityId: userId,
      action: "rol",
      before: { role: profile.role },
      after: { role },
    });
    revalidatePath("/admin/usuarios");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function setArea(userId: string, area: Area, enabled: boolean): Promise<Result> {
  try {
    const admin = await authorize({ superadmin: true });
    const profile = await targetProfile(userId, admin.id);
    if (enabled) {
      await db.insert(schema.userScopes).values({ userId, area }).onConflictDoNothing();
    } else {
      await db.delete(schema.userScopes).where(and(eq(schema.userScopes.userId, userId), eq(schema.userScopes.area, area)));
    }
    await audit(admin, {
      summary: `${enabled ? "dio" : "quitó el"} acceso a ${areaLabels[area]} ${enabled ? "a" : "de"} ${profile.name}`,
      entity: "user",
      entityId: userId,
      action: "areas",
      after: { area, enabled },
    });
    revalidatePath("/admin/usuarios");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function removeUser(userId: string): Promise<Result> {
  try {
    const admin = await authorize({ superadmin: true });
    const profile = await targetProfile(userId, admin.id);
    const { error } = await createAdminClient().auth.admin.deleteUser(userId);
    if (error) throw error;
    // El perfil y sus áreas se borran en cascada con el usuario de Auth.
    await audit(admin, {
      summary: `quitó el acceso al panel a ${profile.name}`,
      entity: "user",
      entityId: userId,
      action: "eliminar",
      before: { email: profile.email, role: profile.role },
    });
    revalidatePath("/admin/usuarios");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
