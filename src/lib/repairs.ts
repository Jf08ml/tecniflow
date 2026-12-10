import type { OrderStatus } from "@/db/schema";

/**
 * Datos compartidos de las órdenes de reparación (web pública y panel).
 * No importa valores del esquema para no llevar Drizzle al navegador.
 */

export type { OrderStatus };

export const orderStatuses = ["recibido", "diagnostico", "reparacion", "listo", "entregado"] as const satisfies readonly OrderStatus[];

// Falla al compilar si el enum de la base de datos y esta lista dejan de coincidir.
type Missing = Exclude<OrderStatus, (typeof orderStatuses)[number]>;
const _sameStatuses: Missing extends never ? true : never = true;
void _sameStatuses;

export const statusLabels: Record<OrderStatus, string> = {
  recibido: "Recibido",
  diagnostico: "Diagnóstico",
  reparacion: "Reparación",
  listo: "Listo para recoger",
  entregado: "Entregado",
};

export const deviceTypes = ["portatil", "pc", "consola", "otro"] as const;
export type DeviceType = (typeof deviceTypes)[number];

export const deviceLabels: Record<string, string> = {
  portatil: "Portátil",
  pc: "PC de escritorio",
  consola: "Consola",
  otro: "Otro equipo",
};

/** Posición del estado en la barra de 4 pasos (entregado = 4: todos hechos). */
export function statusStep(status: OrderStatus) {
  return orderStatuses.indexOf(status);
}

export function nextStatus(status: OrderStatus): OrderStatus | null {
  return orderStatuses[statusStep(status) + 1] ?? null;
}

/** Formato del código: TF- y el número con al menos 4 dígitos (TF-0007, TF-12345). */
export function formatOrderCode(n: number) {
  return `TF-${String(n).padStart(4, "0")}`;
}

/**
 * Acepta lo que escriba el cliente ("tf-7", "TF0007", "#TF-0007", "7") y lo
 * devuelve como "TF-0007". null si no parece un código.
 */
export function normalizeOrderCode(input: string): string | null {
  const m = input.trim().toUpperCase().replace(/^#/, "").match(/^(?:TF)?[\s-]*(\d{1,9})$/);
  if (!m) return null;
  const n = Number(m[1]);
  return n > 0 ? formatOrderCode(n) : null;
}
