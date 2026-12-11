"use server";

import { after } from "next/server";
import { asc, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { formatPrice } from "@/data/catalog";
import type { CartItem } from "@/lib/cart";
import { notifyNewSaleOrder } from "@/lib/notify";
import { deliveries, MAX_QTY_PER_ITEM, orderWhatsappMessage } from "@/lib/orders";

const Lines = z
  .array(z.object({ variantId: z.uuid(), qty: z.number().int().min(1).max(MAX_QTY_PER_ITEM) }))
  .max(30, "El carrito tiene demasiados productos.");

type Line = z.infer<typeof Lines>[number];

export type CartCheck = { items: CartItem[]; notices: string[]; changed: boolean };

/**
 * Compara el carrito con la base de datos: quita lo que ya no existe, está
 * oculto o agotado; ajusta cantidades al stock y actualiza precios y nombres.
 */
async function checkLines(lines: Line[]): Promise<CartCheck> {
  if (lines.length === 0) return { items: [], notices: [], changed: false };
  const rows = await db.query.variants.findMany({
    where: inArray(
      schema.variants.id,
      lines.map((l) => l.variantId),
    ),
    with: {
      product: {
        columns: { name: true, slug: true, store: true, basePrice: true, visible: true },
        with: { images: { columns: { url: true }, orderBy: [asc(schema.productImages.sortOrder)], limit: 1 } },
      },
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const variantCount = new Map<string, number>();
  if (rows.length) {
    const siblings = await db
      .select({ productId: schema.variants.productId })
      .from(schema.variants)
      .where(inArray(schema.variants.productId, [...new Set(rows.map((r) => r.productId))]));
    for (const s of siblings) variantCount.set(s.productId, (variantCount.get(s.productId) ?? 0) + 1);
  }

  const items: CartItem[] = [];
  const notices: string[] = [];
  let changed = false;

  for (const line of lines) {
    const v = byId.get(line.variantId);
    const price = v ? (v.price ?? v.product.basePrice) : null;
    const label = v && (variantCount.get(v.productId) ?? 1) > 1 ? v.label : "";
    const fullName = v ? `${v.product.name}${label ? ` (${label})` : ""}` : "Un producto";

    if (!v || !v.product.visible || price === null) {
      notices.push(`${fullName} ya no está disponible y lo quitamos del carrito.`);
      changed = true;
      continue;
    }
    if (v.stock <= 0) {
      notices.push(`${fullName} se agotó y lo quitamos del carrito.`);
      changed = true;
      continue;
    }
    let qty = line.qty;
    if (qty > v.stock) {
      qty = v.stock;
      notices.push(`De ${fullName} solo quedan ${v.stock}; ajustamos la cantidad.`);
      changed = true;
    }
    items.push({
      variantId: v.id,
      store: v.product.store,
      productSlug: v.product.slug,
      name: v.product.name,
      variantLabel: label,
      price,
      image: v.product.images[0]?.url ?? null,
      qty,
      maxQty: Math.min(v.stock, MAX_QTY_PER_ITEM),
    });
  }
  return { items, notices, changed };
}

/** Al abrir la página del pedido: trae precios y stock al día. */
export async function refreshCart(lines: Line[]): Promise<CartCheck> {
  const parsed = Lines.safeParse(lines);
  if (!parsed.success) return { items: [], notices: ["No pudimos leer tu carrito. Vuelve a agregar los productos."], changed: true };
  return checkLines(parsed.data);
}

const Customer = z
  .object({
    name: z.string().trim().min(2, "Escribe tu nombre.").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d][\d\s-]{6,19}$/, "Escribe un número de WhatsApp válido."),
    delivery: z.enum(deliveries, { message: "Elige cómo quieres recibir tu pedido." }),
    address: z.string().trim().max(200, "La dirección es muy larga."),
    city: z.string().trim().max(80, "La ciudad es muy larga."),
    notes: z.string().trim().max(500, "Las notas tienen un máximo de 500 caracteres."),
  })
  .superRefine((c, ctx) => {
    if (c.delivery !== "recoger" && c.address.length < 5)
      ctx.addIssue({ code: "custom", path: ["address"], message: "Escribe la dirección de entrega con el barrio." });
    if (c.delivery === "nacional" && c.city.length < 3)
      ctx.addIssue({ code: "custom", path: ["city"], message: "Escribe la ciudad y el departamento." });
  });

type CustomerField = keyof z.infer<typeof Customer>;

export type PlaceOrderState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Partial<Record<CustomerField, string>>; message?: string }
  | { status: "changed"; check: CartCheck }
  | { status: "ok"; code: string; whatsappText: string; total: string };

export async function placeOrder(_prev: PlaceOrderState, formData: FormData): Promise<PlaceOrderState> {
  // Campo trampa: invisible para personas; los bots lo llenan.
  if (String(formData.get("website") ?? "") !== "") return { status: "error", fieldErrors: {}, message: "No pudimos registrar tu pedido." };

  let rawLines: unknown;
  try {
    rawLines = JSON.parse(String(formData.get("cart") ?? "[]"));
  } catch {
    rawLines = null;
  }
  const lines = Lines.safeParse(rawLines);
  if (!lines.success || lines.data.length === 0)
    return { status: "error", fieldErrors: {}, message: "Tu carrito está vacío. Agrega productos para hacer el pedido." };

  const customer = Customer.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    delivery: formData.get("delivery") ?? "",
    address: formData.get("address") ?? "",
    city: formData.get("city") ?? "",
    notes: formData.get("notes") ?? "",
  });
  if (!customer.success) {
    const fieldErrors: Partial<Record<CustomerField, string>> = {};
    for (const issue of customer.error.issues) fieldErrors[issue.path[0] as CustomerField] ??= issue.message;
    return { status: "error", fieldErrors };
  }

  try {
    const check = await checkLines(lines.data);
    if (check.changed || check.items.length === 0) return { status: "changed", check };

    const c = customer.data;
    const variantRows = await db
      .select({ id: schema.variants.id, sku: schema.variants.sku })
      .from(schema.variants)
      .where(inArray(schema.variants.id, check.items.map((i) => i.variantId)));
    const skuOf = new Map(variantRows.map((v) => [v.id, v.sku]));
    const items = check.items.map((i) => ({
      variantId: i.variantId,
      store: i.store,
      productName: i.name,
      variantLabel: i.variantLabel,
      sku: skuOf.get(i.variantId) ?? "",
      unitPrice: i.price,
      qty: i.qty,
    }));
    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.qty, 0);
    const order = {
      customerName: c.name,
      customerPhone: c.phone.replace(/[\s-]/g, ""),
      delivery: c.delivery,
      address: c.delivery === "recoger" ? null : c.address,
      city: c.delivery === "nacional" ? c.city : c.delivery === "domicilio" ? "Neiva" : null,
      notes: c.notes || null,
      subtotal,
    };

    const code = await db.transaction(async (tx) => {
      const [row] = await tx.insert(schema.saleOrders).values(order).returning({ id: schema.saleOrders.id, code: schema.saleOrders.code });
      await tx.insert(schema.saleOrderItems).values(items.map((i) => ({ ...i, orderId: row.id })));
      return row.code;
    });

    after(() => notifyNewSaleOrder({ code, ...order, items }));
    return {
      status: "ok",
      code,
      total: formatPrice(subtotal),
      whatsappText: orderWhatsappMessage({ code, ...order, items }),
    };
  } catch (error) {
    console.error("[pedidos] no se pudo guardar el pedido", error);
    return {
      status: "error",
      fieldErrors: {},
      message: "No pudimos registrar tu pedido. Intenta de nuevo o escríbenos por WhatsApp.",
    };
  }
}
