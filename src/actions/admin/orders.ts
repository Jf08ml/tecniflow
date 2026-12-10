"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/lib/audit";
import { authorize, NotAllowedError } from "@/lib/auth/session";
import { orderStatuses, statusLabels } from "@/lib/repairs";

type Result = { ok: true } | { ok: false; error: string };

function errorMessage(error: unknown) {
  if (error instanceof NotAllowedError) return error.message;
  console.error("[ordenes]", error);
  return "Algo salió mal. Intenta de nuevo.";
}

const StatusInput = z.object({ id: z.uuid(), status: z.enum(orderStatuses) });

/** Cambia el estado de una orden y deja el paso en order_events (lo ve el cliente) y en el historial. */
export async function setOrderStatus(id: string, status: string): Promise<Result> {
  const parsed = StatusInput.safeParse({ id, status });
  if (!parsed.success) return { ok: false, error: "Estado no válido." };

  try {
    const admin = await authorize({ area: "servicios" });
    const result = await db.transaction(async (tx) => {
      const [order] = await tx
        .select({ code: schema.repairOrders.code, status: schema.repairOrders.status })
        .from(schema.repairOrders)
        .where(eq(schema.repairOrders.id, parsed.data.id))
        .for("update");
      if (!order) return { ok: false, error: "La orden ya no existe." } as const;
      if (order.status === parsed.data.status) return { ok: true } as const;

      await tx.update(schema.repairOrders).set({ status: parsed.data.status }).where(eq(schema.repairOrders.id, parsed.data.id));
      await tx.insert(schema.orderEvents).values({
        orderId: parsed.data.id,
        fromStatus: order.status,
        toStatus: parsed.data.status,
        byUserId: admin.id,
      });
      await audit(
        admin,
        {
          summary: `pasó la orden ${order.code} de ${statusLabels[order.status]} a ${statusLabels[parsed.data.status]}`,
          entity: "repair_order",
          entityId: parsed.data.id,
          action: "estado",
          before: { status: order.status },
          after: { status: parsed.data.status },
        },
        tx,
      );
      return { ok: true } as const;
    });
    refresh();
    return result;
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

const NotesInput = z.object({ id: z.uuid(), notes: z.string().trim().max(2000, "Máximo 2000 caracteres.") });

/** Notas internas del taller (el cliente no las ve). */
export async function saveOrderNotes(id: string, notes: string): Promise<Result> {
  const parsed = NotesInput.safeParse({ id, notes });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  try {
    const admin = await authorize({ area: "servicios" });
    const [before] = await db
      .select({ code: schema.repairOrders.code, notes: schema.repairOrders.notes })
      .from(schema.repairOrders)
      .where(eq(schema.repairOrders.id, parsed.data.id));
    if (!before) return { ok: false, error: "La orden ya no existe." };
    const value = parsed.data.notes || null;
    if (before.notes === value) return { ok: true };
    await db.update(schema.repairOrders).set({ notes: value }).where(eq(schema.repairOrders.id, parsed.data.id));
    await audit(admin, {
      summary: `editó las notas de la orden ${before.code}`,
      entity: "repair_order",
      entityId: parsed.data.id,
      action: "editar",
      before: { notes: before.notes },
      after: { notes: value },
    });
    refresh();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

/** Para solicitudes falsas o duplicadas. */
export async function deleteOrder(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Orden no válida." };
  try {
    const admin = await authorize({ area: "servicios" });
    const [row] = await db.delete(schema.repairOrders).where(eq(schema.repairOrders.id, id)).returning();
    if (!row) return { ok: false, error: "La orden ya no existe." };
    await audit(admin, { summary: `eliminó la orden ${row.code}`, entity: "repair_order", entityId: id, action: "eliminar", before: row });
    refresh();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
