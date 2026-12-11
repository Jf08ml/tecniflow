import type { Metadata } from "next";

/**
 * Datos del negocio. Deben coincidir con el perfil de Google Business
 * para el SEO local. Los valores entre corchetes están pendientes.
 */
export const site = {
  name: "TecniFlow",
  /**
   * Dirección pública del sitio. Si NEXT_PUBLIC_SITE_URL no está definida,
   * en Vercel se usa el dominio de producción que Vercel entrega solo.
   */
  url:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  description:
    "Servicio técnico de computadores y consolas, accesorios, repuestos y ropa urbana.",
  city: "Neiva, Huila",
  address: "Calle 35 Bis 4 Sur #27-37",
  hours: "De 8:00 a. m. a 7:00 p. m.",
  phone: "324 534 9150",
  /** Número de WhatsApp en formato internacional sin "+" ni espacios, p. ej. 573001234567 */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "",
  /** Zona horaria del negocio (fechas del panel). */
  timeZone: "America/Bogota",
  /** Indicativo que se agrega a los números de clientes escritos sin él (WhatsApp del panel). */
  countryCode: "57",
  warrantyDays: "60 días",
  social: [
    { name: "TikTok", url: "https://www.tiktok.com/@tecni_flow_" },
    { name: "Instagram", url: "https://www.instagram.com/tecni_flow_" },
    { name: "Facebook", url: "https://www.facebook.com/share/19qBN3qim4/" },
  ],
  season: "[TEMPORADA]",
  dropName: "[NOMBRE]",
} as const;

/**
 * Vista previa al compartir un enlace (WhatsApp, Facebook…). Next reemplaza
 * todo el bloque openGraph cuando una página define el suyo, así que cada
 * página debe partir de esta base para no perder la imagen.
 */
export const openGraphBase: NonNullable<Metadata["openGraph"]> = {
  siteName: site.name,
  locale: "es_CO",
  type: "website",
  images: [{ url: "/brand/vista-previa.jpg", width: 1200, height: 630, alt: "Logo de TecniFlow" }],
};

/** Enlace para llamar al negocio desde el celular. */
export const phoneHref = `tel:+${site.countryCode}${site.phone.replace(/\D/g, "")}`;

export function whatsappLink(message?: string) {
  const base = site.whatsapp ? `https://wa.me/${site.whatsapp}` : "#contacto";
  if (!site.whatsapp || !message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

/** Chat de WhatsApp con un cliente. Si escribió el número sin indicativo, se agrega el del país. */
export function customerWhatsappLink(phone: string, message?: string) {
  const digits = phone.replace(/\D/g, "");
  const intl = phone.trim().startsWith("+") || digits.length > 10 ? digits : `${site.countryCode}${digits}`;
  return `https://wa.me/${intl}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
