import "server-only";

type Email = { to: string[]; subject: string; html: string; text: string };

/** Remitente de los avisos. El dominio debe estar verificado en Resend. */
const from = process.env.EMAIL_FROM || "TecniFlow <avisos@tecniflow.com.co>";

/**
 * Envía un correo con la API de Resend. Sin RESEND_API_KEY no envía nada
 * (útil en desarrollo). Nunca lanza error: un aviso que falla no debe
 * tumbar la acción que lo originó.
 */
export async function sendEmail({ to, subject, html, text }: Email) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email] sin RESEND_API_KEY, no se envía: ${subject}`);
    return;
  }
  if (to.length === 0) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html, text }),
    });
    if (!res.ok) console.error(`[email] Resend respondió ${res.status}: ${await res.text()}`);
  } catch (error) {
    console.error("[email] no se pudo enviar", error);
  }
}

/** Escapa texto escrito por clientes antes de ponerlo en el HTML del correo. */
export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
