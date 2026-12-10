import type { Metadata } from "next";
import { ServicesBoard } from "@/components/admin/services/ServicesBoard";
import { getAdminServices } from "@/db/admin-queries";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Servicios" };

export default async function ServicesPage() {
  await requireAdminPage("servicios");
  const services = await getAdminServices();
  return <ServicesBoard services={services} />;
}
