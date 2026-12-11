"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { notifyNewRepairOrder } from "@/lib/notify";
import { deviceTypes, normalizeOrderCode } from "@/lib/repairs";

export type TrackFormState = { error?: string; value?: string };

/** Formulario "Consulta tu reparación": normaliza el código y abre su página. */
export async function findOrder(_prev: TrackFormState, formData: FormData): Promise<TrackFormState> {
  const value = String(formData.get("code") ?? "");
  const code = normalizeOrderCode(value);
  if (!code) return { error: "Escribe el código que te dimos, por ejemplo TF-0012.", value };
  redirect(`/tecnologia/seguimiento/${code}`);
}

const RepairRequest = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre.").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{6,19}$/, "Escribe un número de WhatsApp válido."),
  deviceType: z.enum(deviceTypes, { message: "Elige el tipo de equipo." }),
  issue: z.string().trim().min(10, "Cuéntanos un poco más de la falla (mínimo 10 caracteres).").max(1000, "Máximo 1000 caracteres."),
});

export type RepairFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Partial<Record<keyof z.infer<typeof RepairRequest>, string>>; values: Record<string, string> }
  | { status: "failed"; message: string; values: Record<string, string> }
  | { status: "ok"; name: string; code: string };

export async function requestRepair(_prev: RepairFormState, formData: FormData): Promise<RepairFormState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    deviceType: String(formData.get("deviceType") ?? ""),
    issue: String(formData.get("issue") ?? ""),
  };

  // Campo trampa: invisible para personas, los bots lo llenan. Se responde "ok" sin guardar nada.
  if (String(formData.get("website") ?? "") !== "") return { status: "ok", name: values.name, code: "" };

  const parsed = RepairRequest.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", fieldErrors, values };
  }

  const { name, phone, deviceType, issue } = parsed.data;
  try {
    const code = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(schema.repairOrders)
        .values({ customerName: name, customerPhone: phone.replace(/[\s-]/g, ""), deviceType, issue })
        .returning({ id: schema.repairOrders.id, code: schema.repairOrders.code });
      await tx.insert(schema.orderEvents).values({ orderId: order.id, toStatus: "recibido" });
      return order.code;
    });
    // El aviso al equipo sale después de responderle al cliente.
    after(() => notifyNewRepairOrder({ code, name, phone, deviceType, issue }));
    return { status: "ok", name, code };
  } catch (error) {
    console.error("[repairs] no se pudo guardar la solicitud", error);
    return {
      status: "failed",
      message: "No pudimos registrar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.",
      values,
    };
  }
}
