import { Suspense } from "react";
import type { Metadata } from "next";
import { ServicesBoard } from "@/components/admin/services/ServicesBoard";
import { PageSkeleton } from "@/components/admin/ui";
import { getAdminServices } from "@/db/admin-queries";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Servicios" };

export default function ServicesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Services />
    </Suspense>
  );
}

async function Services() {
  await requireAdminPage("servicios");
  const services = await getAdminServices();
  return <ServicesBoard services={services} />;
}
