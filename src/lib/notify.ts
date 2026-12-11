import "server-only";
import { eq, inArray, or } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Area, Delivery } from "@/db/schema";
import { formatPrice } from "@/data/catalog";
import { escapeHtml, sendEmail } from "@/lib/email";
import { deliveryLabels } from "@/lib/orders";
import { deviceLabels } from "@/lib/repairs";
import { customerWhatsappLink, site } from "@/lib/site";

/** Correos de los Superadmin y de quienes tienen alguna de estas áreas. */
async function recipients(areas: Area[]) {
  const withArea = db
    .select({ id: schema.userScopes.userId })
    .from(schema.userScopes)
    .where(inArray(schema.userScopes.area, areas));
  const rows = await db
    .select({ email: schema.profiles.email })
    .from(schema.profiles)
    .where(or(eq(schema.profiles.role, "superadmin"), inArray(schema.profiles.id, withArea)));
  return [...new Set(rows.map((r) => r.email))];
}

/** Correo de aviso con una tabla de datos, el botón de WhatsApp al cliente y el enlace al panel. */
function noticeEmail(o: { title: string; intro: string; rows: [string, string][]; extraHtml?: string; extraText?: string[]; chatUrl: string; panelUrl: string }) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#0A1F5C">
  <h2 style="margin:0 0 4px">${escapeHtml(o.title)}</h2>
  <p style="margin:0 0 16px;color:#4A5A80">${escapeHtml(o.intro)}</p>
  <table style="border-collapse:collapse;width:100%">
    ${o.rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#4A5A80;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
      )
      .join("")}
  </table>
  ${o.extraHtml ?? ""}
  <p style="margin:20px 0 0">
    <a href="${escapeHtml(o.chatUrl)}" style="display:inline-block;background:#1E9BFF;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:bold">Escribir por WhatsApp</a>
    &nbsp;
    <a href="${o.panelUrl}" style="color:#1E9BFF">Ver en el panel</a>
  </p>
</div>`;
  const text = [
    o.title,
    ...o.rows.map(([k, v]) => `${k}: ${v}`),
    ...(o.extraText ?? []),
    "",
    `Escribir por WhatsApp: ${o.chatUrl}`,
    `Ver en el panel: ${o.panelUrl}`,
  ].join("\n");
  return { html, text };
}

type NewRepair = { code: string; name: string; phone: string; deviceType: string; issue: string };

/** Aviso de una solicitud de reparación nueva: Superadmin y área Servicios. */
export async function notifyNewRepairOrder(order: NewRepair) {
  try {
    const device = deviceLabels[order.deviceType] ?? order.deviceType;
    const { html, text } = noticeEmail({
      title: `Nueva orden ${order.code}`,
      intro: "Llegó una solicitud de reparación desde la web.",
      rows: [
        ["Cliente", order.name],
        ["WhatsApp", order.phone],
        ["Equipo", device],
        ["Falla", order.issue],
      ],
      chatUrl: customerWhatsappLink(order.phone, `Hola ${order.name}, te escribimos de ${site.name} por tu orden ${order.code}.`),
      panelUrl: `${site.url}/admin/ordenes`,
    });
    await sendEmail({ to: await recipients(["servicios"]), subject: `Nueva orden ${order.code}: ${device} de ${order.name}`, html, text });
  } catch (error) {
    console.error("[notify] no se pudo avisar la orden", order.code, error);
  }
}

type NewSale = {
  code: string;
  customerName: string;
  customerPhone: string;
  delivery: Delivery;
  address: string | null;
  city: string | null;
  notes: string | null;
  subtotal: number;
  items: { store: "tech" | "moda"; productName: string; variantLabel: string; sku: string; unitPrice: number; qty: number }[];
};

/** Aviso de un pedido nuevo de la tienda: Superadmin y las áreas de las tiendas del pedido. */
export async function notifyNewSaleOrder(order: NewSale) {
  try {
    const where = [order.address, order.city].filter(Boolean).join(", ");
    const itemLine = (i: NewSale["items"][number]) =>
      `${i.qty} × ${i.productName}${i.variantLabel ? ` (${i.variantLabel})` : ""} · ${i.sku}: ${formatPrice(i.unitPrice * i.qty)}`;
    const { html, text } = noticeEmail({
      title: `Nuevo pedido ${order.code}`,
      intro: "Llegó un pedido desde la tienda web. Confírmale disponibilidad y forma de pago por WhatsApp.",
      rows: [
        ["Cliente", order.customerName],
        ["WhatsApp", order.customerPhone],
        ["Entrega", deliveryLabels[order.delivery] + (where ? `: ${where}` : "")],
        ...(order.notes ? [["Notas", order.notes] as [string, string]] : []),
        ["Subtotal", formatPrice(order.subtotal)],
      ],
      extraHtml: `<ul style="margin:16px 0 0;padding-left:18px">${order.items.map((i) => `<li style="margin:4px 0">${escapeHtml(itemLine(i))}</li>`).join("")}</ul>`,
      extraText: ["", "Productos:", ...order.items.map((i) => `- ${itemLine(i)}`)],
      chatUrl: customerWhatsappLink(order.customerPhone, `Hola ${order.customerName}, te escribimos de ${site.name} por tu pedido ${order.code}.`),
      panelUrl: `${site.url}/admin/pedidos`,
    });
    const areas = [...new Set(order.items.map((i) => i.store))];
    await sendEmail({
      to: await recipients(areas),
      subject: `Nuevo pedido ${order.code} de ${order.customerName}: ${formatPrice(order.subtotal)}`,
      html,
      text,
    });
  } catch (error) {
    console.error("[notify] no se pudo avisar el pedido", order.code, error);
  }
}
