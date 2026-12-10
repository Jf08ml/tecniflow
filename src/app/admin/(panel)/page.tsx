import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/admin/ui";
import { homePathFor } from "@/lib/auth/permissions";
import { requireAdminPage } from "@/lib/auth/session";

/** /admin lleva a la primera sección a la que la persona tiene acceso. */
export default function AdminHome() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GoHome />
    </Suspense>
  );
}

async function GoHome(): Promise<null> {
  const admin = await requireAdminPage();
  redirect(homePathFor(admin));
}
