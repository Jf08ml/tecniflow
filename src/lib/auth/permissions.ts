import type { Area, Role, Store } from "@/db/schema";

export type Admin = {
  id: string;
  name: string;
  email: string;
  role: Role;
  areas: Area[];
};

export const areaLabels: Record<Area, string> = {
  tech: "Tienda tecnológica",
  moda: "Tienda de ropa",
  servicios: "Servicios",
};

export const allAreas: Area[] = ["tech", "moda", "servicios"];

export const storeLabels: Record<Store, string> = { tech: "Tienda tecnológica", moda: "Tienda de ropa" };

export function isSuperadmin(admin: Admin) {
  return admin.role === "superadmin";
}

/** El Superadmin puede todo; un Admin solo en las áreas que tiene asignadas. */
export function canManage(admin: Admin, area: Area) {
  return isSuperadmin(admin) || admin.areas.includes(area);
}

export function storesFor(admin: Admin): Store[] {
  return (["tech", "moda"] as const).filter((s) => canManage(admin, s));
}

/** Primera página del panel a la que el usuario tiene acceso. */
export function homePathFor(admin: Admin) {
  if (storesFor(admin).length > 0) return "/admin/inventario";
  if (canManage(admin, "servicios")) return "/admin/servicios";
  if (isSuperadmin(admin)) return "/admin/usuarios";
  return "/admin/sin-acceso";
}
