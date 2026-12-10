import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Destino de los enlaces de correo (invitación y recuperación de contraseña).
 * Acepta las dos formas que usa Supabase:
 *   - ?token_hash=…&type=invite|recovery  (plantillas de correo de este proyecto; funciona en cualquier navegador)
 *   - ?code=…                              (flujo PKCE; debe abrirse en el mismo navegador)
 * Abre una sesión temporal que solo sirve para crear la contraseña: el panel sigue
 * pidiendo contraseña + código.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = params.get("next") ?? "/admin/nueva-clave";
  const safeNext = next.startsWith("/admin/") ? next : "/admin/nueva-clave";

  const supabase = await createClient();
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");

  let ok = false;
  if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }

  const url = request.nextUrl.clone();
  url.search = "";
  if (ok) {
    url.pathname = safeNext;
  } else {
    url.pathname = "/admin/login";
    url.searchParams.set("enlace", "vencido");
  }
  return NextResponse.redirect(url);
}
