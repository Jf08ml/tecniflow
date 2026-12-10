import { Suspense } from "react";
import { AdminSidebar, AdminSidebarSkeleton } from "@/components/admin/AdminSidebar";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <Suspense fallback={<AdminSidebarSkeleton />}>
        <AdminSidebar />
      </Suspense>
      <main className="flex min-w-0 flex-1 flex-col gap-[22px] px-4 pt-6 pb-10 sm:px-8 sm:pt-7">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="flex animate-pulse flex-col gap-5">
      <div className="h-9 w-56 rounded-lg bg-[#DCE4F0]" />
      <div className="h-5 w-96 max-w-full rounded bg-[#E3E9F3]" />
      <div className="h-64 rounded-[20px] bg-white" />
    </div>
  );
}
