/**
 * Datos del negocio. Los valores entre corchetes están pendientes:
 * reemplázalos con la información real (deben coincidir con el perfil
 * de Google Business para el SEO local).
 */
export const site = {
  name: "TecniFlow",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Servicio técnico de computadores y consolas, accesorios, repuestos y ropa urbana.",
  city: "[TU CIUDAD]",
  address: "[TU DIRECCIÓN]",
  hours: "[HORARIO DE ATENCIÓN]",
  phone: "[TU TELÉFONO]",
  /** Número de WhatsApp en formato internacional sin "+" ni espacios, p. ej. 573001234567 */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "",
  /** Zona horaria del negocio (fechas del panel). */
  timeZone: "America/Bogota",
  warrantyDays: "[X días]",
  exchangeDays: "[X días]",
  season: "[TEMPORADA]",
  dropName: "[NOMBRE]",
} as const;

export function whatsappLink(message?: string) {
  const base = site.whatsapp ? `https://wa.me/${site.whatsapp}` : "#contacto";
  if (!site.whatsapp || !message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
