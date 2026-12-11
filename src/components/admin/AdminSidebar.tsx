import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "@/actions/auth";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { AdminNav, type NavItem } from "@/components/admin/AdminNav";
import { canManage, isSuperadmin, storesFor } from "@/lib/auth/permissions";
import { countNewOrders } from "@/db/repair-queries";
import { countNewSales } from "@/db/sale-queries";
import { getAdmin } from "@/lib/auth/session";

const shell = "flex shrink-0 flex-col gap-1.5 bg-[#040A1C] px-4 py-4 text-[#C4D3F0] lg:sticky lg:top-0 lg:h-svh lg:w-[240px] lg:py-5";

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2 px-2 pt-1 pb-3 text-[#EAF2FF] lg:pb-5">
      <LogoMark size={32} tone="dark" />
      <Wordmark className="text-lg" />
      <span className="rounded-md border border-[rgba(53,224,255,0.35)] px-1.5 py-0.5 font-mono text-[10px] text-[#35E0FF]">ADMIN</span>
    </Link>
  );
}

export async function AdminSidebar() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const items: NavItem[] = [];
  if (storesFor(admin).length) {
    const fresh = await countNewSales();
    items.push({
      href: "/admin/pedidos",
      label: "Pedidos",
      icon: "bag",
      ...(fresh > 0 && { badge: String(fresh), badgeLabel: `${fresh} ${fresh === 1 ? "nuevo" : "nuevos"}` }),
    });
    items.push({ href: "/admin/inventario", label: "Inventario", icon: "box" });
  }
  if (canManage(admin, "servicios")) {
    const fresh = await countNewOrders();
    items.push({
      href: "/admin/ordenes",
      label: "Órdenes",
      icon: "clipboard",
      ...(fresh > 0 && { badge: String(fresh), badgeLabel: `${fresh} ${fresh === 1 ? "nueva" : "nuevas"}` }),
    });
    items.push({ href: "/admin/servicios", label: "Servicios", icon: "wrench" });
  }
  if (canManage(admin, "moda")) items.push({ href: "/admin/ajustes", label: "Ajustes", icon: "settings" });
  if (isSuperadmin(admin)) items.push({ href: "/admin/usuarios", label: "Usuarios y roles", icon: "users", badge: "SUPER" });

  return (
    <aside className={shell}>
      <Brand />
      <AdminNav items={items} />
      <div className="mt-3 flex items-center gap-2.5 rounded-[14px] bg-[#0A1430] px-3 py-3 lg:mt-auto">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[#1E9BFF] text-sm font-bold text-[#04122E]"
        >
          {admin.name.charAt(0).toUpperCase()}
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-sm font-semibold text-[#EAF2FF]">{admin.name}</span>
          <span className="text-xs text-[#35E0FF]">{isSuperadmin(admin) ? "Superadmin" : "Admin"}</span>
        </span>
        <form action={signOut}>
          <button
            type="submit"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="grid size-11 cursor-pointer place-items-center rounded-xl text-[#A9BCE0] hover:bg-[#13214A] hover:text-white"
          >
            <LogOut aria-hidden="true" className="size-5" />
          </button>
        </form>
      </div>
    </aside>
  );
}

export function AdminSidebarSkeleton() {
  return (
    <aside className={shell} aria-busy="true">
      <Brand />
      <div className="flex animate-pulse flex-col gap-1.5">
        <div className="h-11 rounded-xl bg-[#0A1430]" />
        <div className="h-11 rounded-xl bg-[#0A1430]" />
      </div>
    </aside>
  );
}
