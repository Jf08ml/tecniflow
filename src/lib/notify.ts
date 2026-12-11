import "server-only";
import { eq, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { escapeHtml, sendEmail } from "@/lib/email";
import { deviceLabels } from "@/lib/repairs";
import { customerWhatsappLink, site } from "@/lib/site";

type NewOrder = { code: string; name: string; phone: string; deviceType: string; issue: string };

/** Correos de quienes ven las órdenes en el panel: Superadmin y el área Servicios. */
async function orderRecipients() {
  const rows = await db
    .select({ email: schema.profiles.email })
    .from(schema.profiles)
    .where(
      or(
        eq(schema.profiles.role, "superadmin"),
        sql`exists (select 1 from ${schema.userScopes} where ${schema.userScopes.userId} = ${schema.profiles.id} and ${schema.userScopes.area} = 'servicios')`,
      ),
    );
  return [...new Set(rows.map((r) => r.email))];
}

/** Aviso por correo de una solicitud de reparación nueva. */
export async function notifyNewRepairOrder(order: NewOrder) {
  try {
    const to = await orderRecipients();
    const device = deviceLabels[order.deviceType] ?? order.deviceType;
    const panelUrl = `${site.url}/admin/ordenes`;
    const chatUrl = customerWhatsappLink(order.phone, `Hola ${order.name}, te escribimos de ${site.name} por tu orden ${order.code}.`);

    const rows: [string, string][] = [
      ["Cliente", order.name],
      ["WhatsApp", order.phone],
      ["Equipo", device],
      ["Falla", order.issue],
    ];
    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;color:#0A1F5C">
  <h2 style="margin:0 0 4px">Nueva orden ${escapeHtml(order.code)}</h2>
  <p style="margin:0 0 16px;color:#4A5A80">Llegó una solicitud de reparación desde la web.</p>
  <table style="border-collapse:collapse;width:100%">
    ${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#4A5A80;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
      )
      .join("")}
  </table>
  <p style="margin:20px 0 0">
    <a href="${escapeHtml(chatUrl)}" style="display:inline-block;background:#1E9BFF;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:bold">Escribir por WhatsApp</a>
    &nbsp;
    <a href="${panelUrl}" style="color:#1E9BFF">Ver en el panel</a>
  </p>
</div>`;
    const text = [
      `Nueva orden ${order.code}`,
      ...rows.map(([k, v]) => `${k}: ${v}`),
      "",
      `Escribir por WhatsApp: ${chatUrl}`,
      `Ver en el panel: ${panelUrl}`,
    ].join("\n");

    await sendEmail({ to, subject: `Nueva orden ${order.code}: ${device} de ${order.name}`, html, text });
  } catch (error) {
    console.error("[notify] no se pudo avisar la orden", order.code, error);
  }
}
