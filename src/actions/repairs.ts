"use server";

import { z } from "zod";

const RepairRequest = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre."),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{6,19}$/, "Escribe un número de WhatsApp válido."),
  deviceType: z.enum(["portatil", "pc", "consola", "otro"], { message: "Elige el tipo de equipo." }),
  issue: z.string().trim().min(10, "Cuéntanos un poco más de la falla (mínimo 10 caracteres).").max(1000),
});

export type RepairFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Partial<Record<keyof z.infer<typeof RepairRequest>, string>>; values: Record<string, string> }
  | { status: "ok"; name: string };

export async function requestRepair(_prev: RepairFormState, formData: FormData): Promise<RepairFormState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    deviceType: String(formData.get("deviceType") ?? ""),
    issue: String(formData.get("issue") ?? ""),
  };
  const parsed = RepairRequest.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", fieldErrors, values };
  }

  // TODO Fase 2/3: guardar en repairOrders (Supabase + Drizzle), generar el
  // código "TF-0000" y avisar al equipo. Por ahora solo se registra en el servidor.
  console.info("[repairs] nueva solicitud", parsed.data);

  return { status: "ok", name: parsed.data.name };
}
