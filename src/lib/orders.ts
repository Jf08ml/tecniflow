import type { Delivery, SaleStatus } from "@/db/schema";
import { formatPrice } from "@/data/catalog";

/**
 * Datos compartidos de los pedidos de la tienda (web pública y panel).
 * No importa valores del esquema para no llevar Drizzle al navegador.
 */

export type { Delivery, SaleStatus };

export const deliveries = ["recoger", "domicilio", "nacional"] as const satisfies readonly Delivery[];
export const saleStatuses = ["nuevo", "confirmado", "despachado", "entregado", "cancelado"] as const satisfies readonly SaleStatus[];

// Fallan al compilar si los enums de la base de datos y estas listas dejan de coincidir.
type MissingDelivery = Exclude<Delivery, (typeof deliveries)[number]>;
type MissingStatus = Exclude<SaleStatus, (typeof saleStatuses)[number]>;
const _same: [MissingDelivery, MissingStatus] extends [never, never] ? true : never = true;
void _same;

export const deliveryLabels: Record<Delivery, string> = {
  recoger: "Recoger en el local",
  domicilio: "Domicilio en Neiva",
  nacional: "Envío nacional",
};

export const deliveryHints: Record<Delivery, string> = {
  recoger: "Sin costo. Te avisamos cuando esté listo.",
  domicilio: "Te confirmamos el valor del domicilio por WhatsApp.",
  nacional: "Por transportadora. Te confirmamos el valor del envío por WhatsApp.",
};

/** "Despachado" se lee distinto si el cliente recoge en el local. */
export function saleStatusLabel(status: SaleStatus, delivery: Delivery) {
  if (status === "despachado") return delivery === "recoger" ? "Listo para recoger" : "Enviado";
  return { nuevo: "Nuevo", confirmado: "Confirmado", entregado: "Entregado", cancelado: "Cancelado" }[status];
}

/** Máximo de unidades por producto en un pedido (evita pedidos de broma). */
export const MAX_QTY_PER_ITEM = 20;

type MessageItem = { productName: string; variantLabel: string; qty: number; unitPrice: number };

/** Mensaje de WhatsApp que el cliente envía al negocio con su pedido. */
export function orderWhatsappMessage(order: {
  code: string;
  customerName: string;
  delivery: Delivery;
  address?: string | null;
  city?: string | null;
  subtotal: number;
  items: MessageItem[];
}) {
  const lines = order.items.map(
    (i) => `• ${i.qty} × ${i.productName}${i.variantLabel ? ` (${i.variantLabel})` : ""}: ${formatPrice(i.unitPrice * i.qty)}`,
  );
  const where =
    order.delivery === "recoger"
      ? deliveryLabels.recoger
      : `${deliveryLabels[order.delivery]}: ${[order.address, order.city].filter(Boolean).join(", ")}`;
  return [
    `Hola, soy ${order.customerName}. Acabo de hacer el pedido ${order.code} en la web:`,
    "",
    ...lines,
    "",
    `Subtotal: ${formatPrice(order.subtotal)}`,
    `Entrega: ${where}`,
    "",
    "¿Me confirman disponibilidad y forma de pago?",
  ].join("\n");
}
