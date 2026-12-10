import { Suspense } from "react";
import { AdminSidebar, AdminSidebarSkeleton } from "@/components/admin/AdminSidebar";

/** El estado de carga de las páginas está en loading.tsx (un límite por sección). */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <Suspense fallback={<AdminSidebarSkeleton />}>
        <AdminSidebar />
      </Suspense>
      <main className="flex min-w-0 flex-1 flex-col gap-[22px] px-4 pt-6 pb-10 sm:px-8 sm:pt-7">{children}</main>
    </div>
  );
}
