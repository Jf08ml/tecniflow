import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { MobileMenu, type NavLink } from "@/components/site/MobileMenu";

const links: NavLink[] = [
  { href: "/tecnologia#servicio", label: "Servicio técnico" },
  { href: "/tecnologia/tienda?categoria=accesorios", label: "Accesorios" },
  { href: "/tecnologia/tienda?categoria=repuestos", label: "Repuestos" },
  { href: "/tecnologia/seguimiento", label: "Mi reparación" },
  { href: "/tecnologia#contacto", label: "Contacto" },
];

export function TechHeader() {
  return (
    <header className="relative z-10 border-b border-[rgba(120,170,255,0.12)] bg-[rgba(4,10,28,0.9)]">
      <nav
        aria-label="Principal"
        className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-7 px-4 sm:px-6 lg:h-auto lg:py-3.5"
      >
        <Logo variant="tech" />
        <div className="hidden flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[15px] font-medium lg:flex">
          {links.map((l) => (
            <Link key={l.label} href={l.href} className="py-2.5 text-soft hover:text-foreground">
              {l.label}
            </Link>
          ))}
          <Link href="/moda" className="rounded-full bg-[#F4F7FB] px-3.5 py-2.5 font-semibold text-[#0A1F5C]">
            Ropa y Moda →
          </Link>
        </div>
        <div className="flex items-center gap-2.5">
          {/* El carrito llega en la Fase 4 (venta en línea). */}
          <button
            type="button"
            aria-label="Carrito"
            className="grid size-11 cursor-pointer place-items-center rounded-xl border border-[rgba(120,170,255,0.2)] bg-card text-soft"
          >
            <ShoppingBag aria-hidden="true" className="size-5" />
          </button>
          <Link
            href="/tecnologia/agendar"
            className="hidden h-11 items-center rounded-xl bg-primary px-[18px] text-[15px] font-semibold text-primary-foreground sm:flex"
          >
            Agendar reparación
          </Link>
          <MobileMenu
            theme="tech"
            links={links}
            jump={{ href: "/moda", label: "Ir a Ropa y Moda →", className: "bg-[#F4F7FB] text-[#0A1F5C]" }}
          />
        </div>
      </nav>
    </header>
  );
}
