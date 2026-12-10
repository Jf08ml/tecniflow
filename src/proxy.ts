import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SECOND_FACTOR_COOKIE, verify, type SecondFactor } from "@/lib/auth/signed-cookie";

/** Páginas del panel que se abren sin sesión completa. */
const PUBLIC_ADMIN = ["/admin/login", "/admin/nueva-clave"];

/**
 * Primera revisión de permisos: refresca la sesión de Supabase y exige sesión
 * + segundo paso en /admin/*. La segunda revisión (rol y área) se hace en cada
 * página y en cada Server Action.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(toSet) {
          for (const { name, value } of toSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        },
      },
    },
  );

  // No poner código entre createServerClient y getUser: getUser refresca el token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (path.startsWith("/admin") && !PUBLIC_ADMIN.some((p) => path === p || path.startsWith(`${p}/`))) {
    const factor = await verify<SecondFactor>(request.cookies.get(SECOND_FACTOR_COOKIE)?.value);
    if (!user || !factor || factor.uid !== user.id) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      const redirect = NextResponse.redirect(url);
      for (const c of response.cookies.getAll()) redirect.cookies.set(c);
      return redirect;
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/auth/:path*"],
};
