"use server";

import { refresh, updateTag } from "next/cache";
import { and, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { TAGS } from "@/db/queries";
import type { SaleStatus } from "@/db/schema";
import { formatPrice } from "@/data/catalog";
import { audit } from "@/lib/audit";
import { storesFor } from "@/lib/auth/permissions";
import { authorize, NotAllowedError } from "@/lib/auth/session";
import { saleStatuses, saleStatusLabel } from "@/lib/orders";

type Result = { ok: true } | { ok: false; error: string };

/** Error que deshace la transacción y se muestra tal cual. */
class SaleError extends Error {}

function errorMessage(error: unknown) {
  if (error instanceof NotAllowedError || error instanceof SaleError) return error.message;
  console.error("[pedidos]", error);
  return "Algo salió mal. Intenta de nuevo.";
}

/** Pedidos: Superadmin o quien maneje alguna de las tiendas. */
async function authorizeShop() {
  const admin = await authorize();
  if (storesFor(admin).length === 0) throw new NotAllowedError();
  return admin;
}

/** Estados en los que el stock del pedido ya salió del inventario. */
const holdsStock = (s: SaleStatus) => s === "confirmado" || s === "despachado" || s === "entregado";

const StatusInput = z.object({ id: z.uuid(), status: z.enum(saleStatuses) });

/**
 * Cambia el estado. Al confirmar (o saltar a enviado/entregado) descuenta el
 * stock de cada variante; al cancelar o volver a "nuevo" lo devuelve. Si de
 * algún producto no alcanza el stock, no se cambia nada.
 */
export async function setSaleStatus(id: string, status: string): Promise<Result> {
  const parsed = StatusInput.safeParse({ id, status });
  if (!parsed.success) return { ok: false, error: "Estado no válido." };
  const target = parsed.data.status;

  try {
    const admin = await authorizeShop();
    const stockMoved = await db.transaction(async (tx) => {
      const [order] = await tx.select().from(schema.saleOrders).where(eq(schema.saleOrders.id, parsed.data.id)).for("update");
      if (!order) throw new SaleError("El pedido ya no existe.");
      if (order.status === target) return false;

      const items = await tx.select().from(schema.saleOrderItems).where(eq(schema.saleOrderItems.orderId, order.id));
      const take = holdsStock(target) && !order.stockApplied;
      const giveBack = !holdsStock(target) && order.stockApplied;

      for (const item of items) {
        if (!item.variantId) continue; // la variante se borró del inventario
        if (take) {
          const updated = await tx
            .update(schema.variants)
            .set({ stock: sql`${schema.variants.stock} - ${item.qty}` })
            .where(and(eq(schema.variants.id, item.variantId), gte(schema.variants.stock, item.qty)))
            .returning({ id: schema.variants.id });
          if (updated.length === 0) {
            const [v] = await tx.select({ stock: schema.variants.stock }).from(schema.variants).where(eq(schema.variants.id, item.variantId));
            const name = `${item.productName}${item.variantLabel ? ` (${item.variantLabel})` : ""}`;
            throw new SaleError(
              `No alcanza el stock de ${name}: el pedido pide ${item.qty} y hay ${v?.stock ?? 0}. Ajusta el inventario o habla con el cliente antes de confirmar.`,
            );
          }
        }
        if (giveBack) {
          await tx
            .update(schema.variants)
            .set({ stock: sql`${schema.variants.stock} + ${item.qty}` })
            .where(eq(schema.variants.id, item.variantId));
        }
      }

      await tx
        .update(schema.saleOrders)
        .set({ status: target, stockApplied: take ? true : giveBack ? false : order.stockApplied })
        .where(eq(schema.saleOrders.id, order.id));
      await audit(
        admin,
        {
          summary:
            `pasó el pedido ${order.code} de ${saleStatusLabel(order.status, order.delivery)} a ${saleStatusLabel(target, order.delivery)}` +
            (take ? " y descontó el stock" : giveBack ? " y devolvió el stock" : ""),
          entity: "sale_order",
          entityId: order.id,
          action: "estado",
          before: { status: order.status },
          after: { status: target },
        },
        tx,
      );
      return take || giveBack;
    });
    // El stock cambió: la web vuelve a mostrar disponibilidad al día.
    if (stockMoved) updateTag(TAGS.products);
    refresh();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

const ShippingInput = z.object({
  id: z.uuid(),
  value: z
    .string()
    .transform((v) => v.replace(/[^\d]/g, ""))
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || v <= 5_000_000, "Revisa el valor del envío."),
});

/** Valor del envío acordado con el cliente (vacío = por confirmar). */
export async function setShippingCost(id: string, value: string): Promise<Result> {
  const parsed = ShippingInput.safeParse({ id, value });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  try {
    const admin = await authorizeShop();
    const [order] = await db
      .update(schema.saleOrders)
      .set({ shippingCost: parsed.data.value })
      .where(eq(schema.saleOrders.id, parsed.data.id))
      .returning({ code: schema.saleOrders.code });
    if (!order) return { ok: false, error: "El pedido ya no existe." };
    await audit(admin, {
      summary: `puso el envío del pedido ${order.code} en ${parsed.data.value === null ? "por confirmar" : formatPrice(parsed.data.value)}`,
      entity: "sale_order",
      entityId: parsed.data.id,
      action: "editar",
      after: { shippingCost: parsed.data.value },
    });
    refresh();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

/** Borra un pedido que no movió stock (p. ej. una prueba o un pedido falso). */
export async function deleteSaleOrder(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Pedido no válido." };
  try {
    const admin = await authorizeShop();
    const [order] = await db.select().from(schema.saleOrders).where(eq(schema.saleOrders.id, id));
    if (!order) return { ok: false, error: "El pedido ya no existe." };
    if (order.stockApplied) return { ok: false, error: "Este pedido ya descontó stock. Cancélalo primero para devolverlo." };
    await db.delete(schema.saleOrders).where(eq(schema.saleOrders.id, id));
    await audit(admin, {
      summary: `eliminó el pedido ${order.code} de ${order.customerName}`,
      entity: "sale_order",
      entityId: id,
      action: "eliminar",
      before: { code: order.code, customerName: order.customerName, subtotal: order.subtotal },
    });
    refresh();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
