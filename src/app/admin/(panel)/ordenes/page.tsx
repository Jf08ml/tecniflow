import type { Metadata } from "next";
import { OrdersBoard } from "@/components/admin/orders/OrdersBoard";
import { getRepairOrders } from "@/db/repair-queries";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Órdenes" };

export default async function OrdersPage() {
  await requireAdminPage("servicios");
  const orders = await getRepairOrders();
  return <OrdersBoard orders={orders} />;
}
