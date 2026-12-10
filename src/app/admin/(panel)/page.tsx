import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/auth/permissions";
import { requireAdminPage } from "@/lib/auth/session";

/** /admin lleva a la primera sección a la que la persona tiene acceso. */
export default async function AdminHome() {
  const admin = await requireAdminPage();
  redirect(homePathFor(admin));
}
