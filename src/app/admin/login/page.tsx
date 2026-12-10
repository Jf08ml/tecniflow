import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLayout } from "@/components/admin/AuthLayout";
import { LoginFlow } from "@/components/admin/LoginFlow";

export const metadata: Metadata = { title: "Iniciar sesión" };

const notices: Record<string, string> = {
  lista: "Tu contraseña quedó guardada. Ya puedes ingresar.",
};

async function Notice({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const params = await searchParams;
  const clave = typeof params.clave === "string" ? notices[params.clave] : undefined;
  const expired = params.enlace === "vencido" ? "El enlace no es válido o ya venció. Pide uno nuevo desde “¿La olvidaste?”." : undefined;
  return <LoginFlow notice={clave ?? expired} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <AuthLayout>
      <Suspense fallback={<LoginFlow />}>
        <Notice searchParams={searchParams} />
      </Suspense>
    </AuthLayout>
  );
}
