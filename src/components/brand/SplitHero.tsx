import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand/Logo";

/** Entrada en diagonal: dos enlaces a pantalla completa recortados con clip-path. */
export function SplitHero() {
  return (
    <main className="split relative h-svh min-h-[640px] w-full overflow-hidden bg-[#040A1C]">
      <h1 className="sr-only">TecniFlow — servicio técnico, tecnología y ropa</h1>

      {/* MODA (clara) */}
      <Link
        href="/moda"
        data-theme="moda"
        className="half moda bg-background text-foreground"
        aria-label="Entrar a Ropa y Moda"
      >
        <span
          aria-hidden="true"
          className="absolute -bottom-[6%] -left-[2%] font-display text-[26vw] leading-[0.8] font-extrabold tracking-[-1vw] text-[rgba(30,155,255,0.07)]"
        >
          WEAR
        </span>
        <span
          aria-hidden="true"
          className="desktop-only photo-slot absolute top-[12%] left-[30%] grid h-[58%] w-[22%] place-items-center rounded-[200px_200px_24px_24px]"
        >
          <span className="font-mono text-xs text-[#5A6E96]">Foto: look de temporada</span>
        </span>
        <span className="moda-copy absolute flex flex-col gap-5">
          <span className="font-mono text-[13px] tracking-[1px] text-link">TECNIFLOW WEAR</span>
          <span className="font-display text-[clamp(44px,5.6vw,88px)] leading-[0.98] font-extrabold tracking-[-2px]">
            Ropa
            <br />y Moda
          </span>
          <span className="max-w-[340px] text-[17px] leading-relaxed text-[#42557E]">
            Hoodies, camisetas, joggers y gorras con estilo urbano.
          </span>
          <span className="go flex h-[52px] items-center gap-2.5 self-start rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground">
            Ver colección <ArrowRight aria-hidden="true" className="size-[18px]" />
          </span>
        </span>
      </Link>

      {/* TECNOLOGÍA (oscura) */}
      <Link
        href="/tecnologia"
        data-theme="tech"
        className="half tech bg-background text-foreground"
        aria-label="Entrar a Servicio técnico y tecnología"
      >
        <span aria-hidden="true" className="bg-dots absolute inset-0 opacity-100" />
        <span
          aria-hidden="true"
          className="absolute -top-40 -right-50 size-[760px] rounded-full bg-[radial-gradient(circle,rgba(30,155,255,0.24),rgba(4,10,28,0)_65%)]"
        />
        <span
          aria-hidden="true"
          className="desktop-only absolute right-[30%] bottom-[14%] flex w-[230px] flex-col gap-2.5 rounded-2xl border border-[rgba(120,170,255,0.2)] bg-[rgba(10,20,48,0.92)] px-4 py-3.5"
        >
          <span className="flex justify-between text-xs text-muted-foreground">
            <span>Tu equipo</span>
            <span className="font-mono text-accent">#TF-0000</span>
          </span>
          <span className="font-display text-[15px] font-semibold">En reparación</span>
          <span className="grid grid-cols-4 gap-[5px]">
            <span className="h-[5px] rounded-sm bg-sky" />
            <span className="h-[5px] rounded-sm bg-sky" />
            <span className="h-[5px] rounded-sm bg-accent" />
            <span className="h-[5px] rounded-sm bg-track" />
          </span>
        </span>
        <span className="tech-copy absolute flex flex-col gap-5">
          <span className="font-mono text-[13px] tracking-[1px] text-accent">TECNIFLOW TECH</span>
          <span className="font-display text-[clamp(40px,4.6vw,72px)] leading-none font-extrabold tracking-[-2px]">
            Servicio técnico
            <br />y <span className="text-sky">tecnología</span>
          </span>
          <span className="max-w-[360px] text-[17px] leading-relaxed text-muted-foreground">
            Reparación, mantenimiento, accesorios y repuestos para tus equipos.
          </span>
          <span className="go flex h-[52px] items-center gap-2.5 rounded-[14px] bg-primary px-6 text-base font-semibold text-primary-foreground">
            Entrar <ArrowRight aria-hidden="true" className="size-[18px]" />
          </span>
        </span>
      </Link>

      {/* Marca al centro */}
      <div className="pointer-events-none absolute inset-x-0 top-7 flex justify-center">
        <div className="flex items-center gap-2.5 rounded-full border border-[rgba(120,170,255,0.25)] bg-[#040A1C] py-2 pr-[18px] pl-2.5 text-[#EAF2FF]">
          <LogoMark size={36} tone="dark" priority />
          <Wordmark className="text-xl" />
        </div>
      </div>
      <div className="desktop-only pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-[rgba(120,170,255,0.2)] bg-[#040A1C] px-3.5 py-2 font-mono text-xs text-[#8FA6D3]">
        Elige tu mundo
      </div>
    </main>
  );
}
