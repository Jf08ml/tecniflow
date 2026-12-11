import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { SocialLinks } from "@/components/site/SocialLinks";
import { Year } from "@/components/site/Year";

/** El carrito es de las dos tiendas: el pedido usa un encabezado neutro con el tema claro. */
export default function PedidoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="moda" className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-white">
        <nav aria-label="Principal" className="mx-auto flex h-[68px] max-w-[1100px] items-center justify-between gap-4 px-5 sm:px-6">
          <Link href="/" className="text-foreground">
            <Wordmark className="text-xl" />
          </Link>
          <div className="flex gap-x-5 text-[15px] font-medium">
            <Link href="/tecnologia/tienda" className="py-2.5 text-soft hover:text-foreground">
              Tienda tech
            </Link>
            <Link href="/moda" className="py-2.5 text-soft hover:text-foreground">
              Ropa y Moda
            </Link>
          </div>
        </nav>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-border bg-white">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm">
          <SocialLinks className="text-muted-foreground" />
          <span className="text-muted-foreground">
            © <Year /> TecniFlow
          </span>
        </div>
      </footer>
    </div>
  );
}
