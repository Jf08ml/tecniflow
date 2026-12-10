import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main data-theme="tech" className="bg-dots grid min-h-svh place-items-center bg-background px-6 text-foreground">
      <div className="flex max-w-md flex-col items-center gap-5 text-center">
        <LogoMark size={96} tone="dark" />
        <span className="font-mono text-[13px] text-accent">ERROR 404</span>
        <h1 className="font-display text-4xl font-extrabold tracking-[-1px]">Esta página no está en flow</h1>
        <p className="text-muted-foreground">La dirección no existe o cambió. Elige a dónde quieres ir.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/tecnologia" className="flex h-12 items-center rounded-[14px] bg-primary px-5 font-semibold text-primary-foreground">
            Tecnología
          </Link>
          <Link href="/moda" className="flex h-12 items-center rounded-full bg-[#F4F7FB] px-5 font-semibold text-[#0A1F5C]">
            Ropa y Moda
          </Link>
        </div>
        <Link href="/" className="text-sm text-link">
          Volver a <Wordmark />
        </Link>
      </div>
    </main>
  );
}
