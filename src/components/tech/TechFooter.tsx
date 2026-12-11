import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { SocialLinks } from "@/components/site/SocialLinks";
import { Year } from "@/components/site/Year";
import { whatsappLink } from "@/lib/site";

export function TechFooter() {
  return (
    <footer className="border-t border-[rgba(120,170,255,0.12)] pb-24 sm:pb-0">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-5 px-6 py-10 text-sm">
        <Link href="/" className="text-foreground">
          <Wordmark className="text-xl" />
        </Link>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/tecnologia#servicio" className="text-muted-foreground hover:text-foreground">Servicio técnico</Link>
          <Link href="/tecnologia/tienda" className="text-muted-foreground hover:text-foreground">Tienda tech</Link>
          <Link href="/moda" className="text-muted-foreground hover:text-foreground">Ropa y Moda</Link>
          <Link href="/tecnologia#contacto" className="text-muted-foreground hover:text-foreground">Contacto</Link>
        </nav>
        <SocialLinks className="text-muted-foreground" />
        <span className="text-[#8FA6D3]">© <Year /> TecniFlow</span>
      </div>
    </footer>
  );
}

/** Celular: Agendar + WhatsApp fijos abajo. */
export function StickyActionBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2.5 border-t border-border bg-[rgba(4,10,28,0.95)] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
      <Link
        href="/tecnologia/agendar"
        className="flex h-12 flex-1 items-center justify-center rounded-[14px] bg-primary font-semibold text-primary-foreground"
      >
        Agendar
      </Link>
      <a
        href={whatsappLink("Hola, quiero agendar una reparación")}
        className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[14px] border border-[rgba(53,224,255,0.35)] bg-tint font-semibold text-foreground"
      >
        <MessageCircle aria-hidden="true" className="size-5 text-accent" />
        WhatsApp
      </a>
    </div>
  );
}
