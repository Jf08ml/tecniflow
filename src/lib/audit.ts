import "server-only";
import { db, schema } from "@/db";
import type { Admin } from "@/lib/auth/permissions";

type Executor = Pick<typeof db, "insert">;

/** Cada cambio de stock, precio, servicio, orden o usuario deja una fila en audit_log. */
export async function audit(
  admin: Admin,
  entry: {
    summary: string;
    entity: string;
    entityId?: string;
    action: "crear" | "editar" | "eliminar" | "stock" | "visibilidad" | "rol" | "areas" | "invitar" | "estado";
    before?: unknown;
    after?: unknown;
  },
  tx: Executor = db,
) {
  await tx.insert(schema.auditLog).values({
    userId: admin.id,
    summary: entry.summary,
    entity: entry.entity,
    entityId: entry.entityId,
    action: entry.action,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}
