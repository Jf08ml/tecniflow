import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SalesBoard } from "@/components/admin/sales/SalesBoard";
import { PageSkeleton } from "@/components/admin/ui";
import { getSaleOrders } from "@/db/sale-queries";
import { storesFor } from "@/lib/auth/permissions";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pedidos" };

export default function SalesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Sales />
    </Suspense>
  );
}

async function Sales() {
  // Pedidos: Superadmin o quien maneje alguna tienda.
  const admin = await requireAdminPage();
  if (storesFor(admin).length === 0) redirect("/admin");
  const orders = await getSaleOrders();
  return <SalesBoard orders={orders} />;
}
