import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSkeleton } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sin áreas asignadas" };

export default function NoAccessPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NoAccess />
    </Suspense>
  );
}

async function NoAccess() {
  await requireAdminPage();
  return (
    <div className="flex max-w-xl flex-col gap-3 rounded-[20px] border border-border bg-white p-8">
      <h1 className="font-display text-2xl font-bold">Todavía no tienes áreas asignadas</h1>
      <p className="text-muted-foreground">
        Tu cuenta está activa, pero el Superadmin aún no te ha dado acceso a la tienda tecnológica, la tienda de ropa o los
        servicios. Pídele que te asigne un área.
      </p>
    </div>
  );
}
