import { Suspense } from "react";
import type { Metadata } from "next";
import { OrdersBoard } from "@/components/admin/orders/OrdersBoard";
import { PageSkeleton } from "@/components/admin/ui";
import { getRepairOrders } from "@/db/repair-queries";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Órdenes" };

export default function OrdersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  await requireAdminPage("servicios");
  const orders = await getRepairOrders();
  return <OrdersBoard orders={orders} />;
}
