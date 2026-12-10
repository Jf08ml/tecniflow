import type { Metadata } from "next";
import { AuthLayout } from "@/components/admin/AuthLayout";
import { NewPasswordForm } from "@/components/admin/NewPasswordForm";

export const metadata: Metadata = { title: "Crear contraseña" };

/** Destino de la invitación y de la recuperación (después de /auth/confirm). */
export default function NewPasswordPage() {
  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[28px] font-bold tracking-[-0.5px] sm:text-[30px]">Crea tu contraseña</h1>
        <p className="text-[15px] leading-normal text-muted-foreground">
          Usa al menos 10 caracteres. Después ingresas con tu correo, esta contraseña y un código que te llega al correo.
        </p>
      </div>
      <NewPasswordForm />
    </AuthLayout>
  );
}
