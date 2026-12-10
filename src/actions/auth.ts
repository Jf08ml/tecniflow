"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { loadAdmin } from "@/lib/auth/session";
import { homePathFor } from "@/lib/auth/permissions";
import {
  PASSWORD_STEP_COOKIE,
  SECOND_FACTOR_COOKIE,
  sign,
  verify,
  type PasswordStep,
} from "@/lib/auth/signed-cookie";
import { site } from "@/lib/site";
import { createClient, createStatelessClient } from "@/lib/supabase/server";

const secure = process.env.NODE_ENV === "production";
const PASSWORD_STEP_TTL = 10 * 60; // 10 minutos para escribir el código
const REMEMBER_TTL = 30 * 24 * 60 * 60; // 30 días
const SESSION_TTL = 12 * 60 * 60; // sin "mantener sesión": 12 h y se borra al cerrar el navegador

export type LoginState =
  | { step: "password"; error?: string; email?: string }
  | { step: "code"; email: string; error?: string; notice?: string };

const Credentials = z.object({
  email: z.email("Escribe un correo válido.").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Escribe tu contraseña."),
});

async function sendCode(email: string) {
  const { error } = await createStatelessClient().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  if (!error) return null;
  if (error.status === 429 || /rate|seconds/i.test(error.message)) {
    return "Espera un minuto antes de pedir otro código.";
  }
  console.error("[auth] no se pudo enviar el código", error.message);
  return "No pudimos enviar el código. Intenta de nuevo en unos minutos.";
}

/** Paso 1: comprobar la contraseña (sin abrir sesión) y enviar el código. */
export async function loginWithPassword(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = Credentials.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { step: "password", email, error: parsed.error.issues[0].message };

  const check = createStatelessClient();
  const { data, error } = await check.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { step: "password", email, error: "Correo o contraseña incorrectos." };
  // La contraseña es correcta, pero la sesión se abre solo después del código.
  await check.auth.signOut();

  const profile = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, data.user.id) });
  if (!profile) return { step: "password", email, error: "Tu cuenta no tiene acceso al panel. Habla con el Superadmin." };

  const sendError = await sendCode(parsed.data.email);
  if (sendError) return { step: "password", email, error: sendError };

  const remember = formData.get("remember") === "on";
  (await cookies()).set(PASSWORD_STEP_COOKIE, await sign<PasswordStep>({ email: parsed.data.email, remember }, PASSWORD_STEP_TTL), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: PASSWORD_STEP_TTL,
  });
  return { step: "code", email: parsed.data.email };
}

/** Paso 2: el código abre la sesión, solo si el paso 1 se hizo en este navegador. */
export async function verifyCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const jar = await cookies();
  const pending = await verify<PasswordStep>(jar.get(PASSWORD_STEP_COOKIE)?.value);
  if (!pending) return { step: "password", error: "El tiempo para escribir el código terminó. Vuelve a ingresar." };

  const token = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (token.length < 6) return { step: "code", email: pending.email, error: "Escribe los 6 dígitos del código." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: pending.email, token, type: "email" });
  if (error || !data.user) {
    return { step: "code", email: pending.email, error: "El código no es válido o ya venció." };
  }

  const ttl = pending.remember ? REMEMBER_TTL : SESSION_TTL;
  jar.set(SECOND_FACTOR_COOKIE, await sign({ uid: data.user.id }, ttl), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    // Sin maxAge la cookie se borra al cerrar el navegador.
    ...(pending.remember ? { maxAge: ttl } : {}),
  });
  jar.delete(PASSWORD_STEP_COOKIE);

  const admin = await loadAdmin(data.user.id);
  redirect(admin ? homePathFor(admin) : "/admin/login");
}

export async function resendCode(): Promise<LoginState> {
  const pending = await verify<PasswordStep>((await cookies()).get(PASSWORD_STEP_COOKIE)?.value);
  if (!pending) return { step: "password", error: "El tiempo terminó. Vuelve a ingresar." };
  const sendError = await sendCode(pending.email);
  return sendError
    ? { step: "code", email: pending.email, error: sendError }
    : { step: "code", email: pending.email, notice: "Te enviamos un código nuevo." };
}

/** Un solo punto de entrada para el formulario de inicio de sesión: el botón pulsado decide el paso. */
export async function loginStep(prev: LoginState, formData: FormData): Promise<LoginState> {
  switch (formData.get("intent")) {
    case "code":
      return verifyCode(prev, formData);
    case "resend":
      return resendCode();
    case "back":
      (await cookies()).delete(PASSWORD_STEP_COOKIE);
      return { step: "password", email: prev.email };
    default:
      return loginWithPassword(prev, formData);
  }
}

export type ForgotState = { status: "idle" } | { status: "sent" } | { status: "error"; message: string };

export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const email = z.email().safeParse(String(formData.get("email") ?? "").toLowerCase());
  if (!email.success) return { status: "error", message: "Escribe un correo válido." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${site.url}/auth/confirm?next=/admin/nueva-clave`,
  });
  if (error) console.error("[auth] recuperación", error.message);
  // Siempre la misma respuesta, para no revelar qué correos están registrados.
  return { status: "sent" };
}

export type NewPasswordState = { error?: string };

/** Llega desde el enlace del correo (invitación o recuperación) con una sesión temporal. */
export async function setNewPassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 10) return { error: "Usa al menos 10 caracteres." };
  if (password !== confirm) return { error: "Las contraseñas no coinciden." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "El enlace venció. Pide uno nuevo desde “¿La olvidaste?”." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: /different|same/i.test(error.message) ? "Elige una contraseña distinta a la anterior." : "No pudimos guardar la contraseña." };
  }
  await supabase.auth.signOut();
  redirect("/admin/login?clave=lista");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const jar = await cookies();
  jar.delete(SECOND_FACTOR_COOKIE);
  jar.delete(PASSWORD_STEP_COOKIE);
  redirect("/admin/login");
}
