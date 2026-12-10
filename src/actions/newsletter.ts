"use server";

import { z } from "zod";
import { db, schema } from "@/db";

const Contact = z.union([
  z.email(),
  z.string().regex(/^[+\d][\d\s-]{6,19}$/),
]);

export type NewsletterState = { status: "idle" } | { status: "error"; message: string } | { status: "ok" };

export async function subscribe(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const contact = String(formData.get("contact") ?? "").trim();
  if (!Contact.safeParse(contact).success) {
    return { status: "error", message: "Escribe un correo o un número de WhatsApp válido." };
  }
  try {
    await db.insert(schema.subscribers).values({ contact: contact.toLowerCase(), source: "moda" }).onConflictDoNothing();
  } catch (error) {
    console.error("[newsletter]", error);
    return { status: "error", message: "No pudimos guardar tu contacto. Intenta de nuevo en un momento." };
  }
  return { status: "ok" };
}
