import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Seguimiento público por código. Los códigos son consecutivos y fáciles de
 * adivinar, así que solo se devuelve lo que no identifica al cliente: nada de
 * nombre, teléfono ni descripción de la falla.
 */
export async function getPublicOrder(code: string) {
  const order = await db.query.repairOrders.findFirst({
    where: eq(schema.repairOrders.code, code),
    columns: { id: true, code: true, deviceType: true, status: true, createdAt: true, updatedAt: true },
  });
  if (!order) return null;
  const events = await db
    .select({ toStatus: schema.orderEvents.toStatus, createdAt: schema.orderEvents.createdAt })
    .from(schema.orderEvents)
    .where(eq(schema.orderEvents.orderId, order.id))
    .orderBy(asc(schema.orderEvents.createdAt));
  return {
    code: order.code,
    deviceType: order.deviceType,
    status: order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    events,
  };
}

export type PublicOrder = NonNullable<Awaited<ReturnType<typeof getPublicOrder>>>;

/* Panel: siempre en tiempo real y llamadas después de revisar permisos. */

export async function getRepairOrders() {
  return db.query.repairOrders.findMany({
    orderBy: [desc(schema.repairOrders.createdAt)],
    with: {
      events: {
        orderBy: [asc(schema.orderEvents.createdAt)],
        with: { by: { columns: { name: true } } },
      },
    },
  });
}

export type RepairOrderRow = Awaited<ReturnType<typeof getRepairOrders>>[number];

/** Órdenes nuevas, aún sin revisar (contador del menú). */
export async function countNewOrders() {
  const [row] = await db
    .select({ n: count() })
    .from(schema.repairOrders)
    .where(eq(schema.repairOrders.status, "recibido"));
  return row?.n ?? 0;
}
