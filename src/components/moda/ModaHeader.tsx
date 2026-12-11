import Link from "next/link";
import { Heart, Search, ShoppingBag } from "lucide-react";
import { Logo, Wordmark } from "@/components/brand/Logo";
import { SocialLinks } from "@/components/site/SocialLinks";
import { Year } from "@/components/site/Year";
import { MobileMenu, type NavLink } from "@/components/site/MobileMenu";
import { modaCategories } from "@/data/catalog";
import { site } from "@/lib/site";

const links: NavLink[] = [
  { href: "/moda#nuevo", label: "Novedades" },
  ...modaCategories.map((c) => ({ href: `/moda/${c.slug}`, label: c.name })),
];

const iconBtn =
  "grid size-11 cursor-pointer place-items-center rounded-full border border-input bg-white text-foreground";

export function ModaHeader() {
  return (
    <>
      <div className="bg-[#0A1F5C] px-4 py-2.5 text-center text-[13px] text-[#E3EEFF]">
        Envíos a {site.city} y alrededores
      </div>
      <header className="border-b border-border bg-white">
        <nav
          aria-label="Principal"
          className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-7 px-4 sm:px-6 lg:h-auto lg:py-3.5"
        >
          <Logo variant="moda" />
          <div className="hidden flex-1 flex-wrap items-center justify-center gap-x-[26px] gap-y-1 text-[15px] font-medium lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="py-2.5 text-foreground hover:text-link">
                {l.label}
              </Link>
            ))}
            <Link href="/tecnologia" className="rounded-full bg-[#040A1C] px-3.5 py-2.5 font-semibold text-[#EAF2FF]">
              Tecnología →
            </Link>
          </div>
          <div className="flex gap-2">
            {/* Búsqueda, favoritos y bolsa se conectan en fases posteriores. */}
            <button type="button" aria-label="Buscar" className={`${iconBtn} hidden sm:grid`}>
              <Search aria-hidden="true" className="size-5" />
            </button>
            <button type="button" aria-label="Favoritos" className={`${iconBtn} hidden sm:grid`}>
              <Heart aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Bolsa de compras"
              className="grid size-11 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground"
            >
              <ShoppingBag aria-hidden="true" className="size-5" />
            </button>
            <MobileMenu
              theme="moda"
              links={links}
              jump={{ href: "/tecnologia", label: "Ir a Tecnología →", className: "bg-[#040A1C] text-[#EAF2FF]" }}
            />
          </div>
        </nav>
      </header>
    </>
  );
}

export function ModaFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-5 px-6 py-10 text-sm">
        <Link href="/" className="flex items-baseline gap-1.5 text-foreground">
          <Wordmark className="text-xl" />
          <span className="font-mono text-[11px] tracking-[2px] text-link">WEAR</span>
        </Link>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/moda#nuevo" className="text-muted-foreground hover:text-foreground">Novedades</Link>
          <Link href="/moda#catalogo" className="text-muted-foreground hover:text-foreground">Catálogo</Link>
          <Link href="/moda#lookbook" className="text-muted-foreground hover:text-foreground">Lookbook</Link>
          <Link href="/tecnologia" className="text-muted-foreground hover:text-foreground">Servicio técnico</Link>
        </nav>
        <SocialLinks className="text-muted-foreground" />
        <span className="text-muted-foreground">© <Year /> TecniFlow</span>
      </div>
    </footer>
  );
}
