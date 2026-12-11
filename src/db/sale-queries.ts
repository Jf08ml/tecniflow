import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/* Panel: siempre en tiempo real y llamadas después de revisar permisos. */

export async function getSaleOrders() {
  return db.query.saleOrders.findMany({
    orderBy: [desc(schema.saleOrders.createdAt)],
    limit: 300,
    with: { items: { orderBy: [asc(schema.saleOrderItems.productName)] } },
  });
}

export type SaleOrderRow = Awaited<ReturnType<typeof getSaleOrders>>[number];

/** Pedidos nuevos, aún sin confirmar (contador del menú). */
export async function countNewSales() {
  const [row] = await db.select({ n: count() }).from(schema.saleOrders).where(eq(schema.saleOrders.status, "nuevo"));
  return row?.n ?? 0;
}
