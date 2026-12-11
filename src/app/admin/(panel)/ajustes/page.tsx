import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsBoard } from "@/components/admin/settings/SettingsBoard";
import { PageSkeleton } from "@/components/admin/ui";
import { getAdminSettings } from "@/db/admin-queries";
import { isSuperadmin } from "@/lib/auth/permissions";
import { requireAdminPage } from "@/lib/auth/session";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Ajustes de la tienda" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  // Moda (o Superadmin) edita temporada y drop; el horario es solo del Superadmin.
  const admin = await requireAdminPage("moda");
  const settings = await getAdminSettings();
  return <SettingsBoard settings={settings} canEditBusiness={isSuperadmin(admin)} defaultHours={site.hours} />;
}
