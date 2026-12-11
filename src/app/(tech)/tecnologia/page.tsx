import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle, Wrench } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { LocalBusinessJsonLd, ServicesJsonLd } from "@/components/seo/JsonLd";
import { RepairForm } from "@/components/tech/RepairForm";
import { RepairTracker } from "@/components/tech/RepairTracker";
import { ProcessSteps, ServiceCard } from "@/components/tech/ServiceCard";
import { TechStorePreview } from "@/components/tech/TechStorePreview";
import { getCatalog, getServices, getStoreSettings } from "@/db/queries";
import { openGraphBase, phoneHref, site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Servicio técnico y tecnología",
  description:
    "Reparación y mantenimiento de portátiles, PC y consolas. Accesorios y repuestos con diagnóstico claro antes de reparar.",
  alternates: { canonical: "/tecnologia" },
  openGraph: { ...openGraphBase, title: "TecniFlow Tech — Servicio técnico y tecnología", url: "/tecnologia" },
};

const eyebrow = "font-mono text-[13px] text-accent";
const h2 = "font-display text-[32px] font-bold tracking-[-1px] sm:text-[42px]";

export default async function TecnologiaPage() {
  const [services, techProducts, settings] = await Promise.all([getServices(), getCatalog("tech"), getStoreSettings()]);
  return (
    <main>
      <LocalBusinessJsonLd />
      <ServicesJsonLd services={services} />

      {/* HERO */}
      <section className="relative">
        <div aria-hidden="true" className="bg-dots absolute inset-0" />
        <div
          aria-hidden="true"
          className="absolute -top-45 -right-30 size-[760px] max-w-full rounded-full bg-[radial-gradient(circle,rgba(30,155,255,0.22),rgba(4,10,28,0)_65%)]"
        />
        <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center gap-14 px-5 pt-10 pb-12 sm:px-6 sm:pt-[88px] sm:pb-24">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-[26px]">
            <span className="self-start rounded-full border border-[rgba(53,224,255,0.3)] bg-[rgba(53,224,255,0.06)] px-3.5 py-2 font-mono text-[11px] text-accent sm:text-[13px]">
              Reparación · Mantenimiento · Accesorios · Repuestos
            </span>
            <h1 className="font-display text-[clamp(44px,6vw,76px)] leading-[1.02] font-extrabold tracking-[-2px]">
              Tu tecnología,
              <br className="hidden sm:block" /> siempre en <span className="text-sky">flow</span>.
            </h1>
            <p className="max-w-[520px] text-base leading-relaxed text-muted-foreground sm:text-[19px]">
              Reparamos y mantenemos tus computadores y consolas, y tenemos los accesorios y repuestos que necesitas
              para que sigan funcionando.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/tecnologia/agendar"
                className="flex h-[54px] flex-1 items-center justify-center gap-2.5 rounded-[14px] bg-primary px-[26px] text-base font-semibold text-primary-foreground sm:flex-none"
              >
                Agendar reparación <ArrowRight aria-hidden="true" className="size-[18px]" />
              </Link>
              <Link
                href="/tecnologia/tienda"
                className="flex h-[54px] flex-1 items-center justify-center rounded-[14px] border border-[rgba(120,170,255,0.28)] bg-card px-[26px] text-base font-semibold sm:flex-none"
              >
                Ver accesorios
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-[22px] gap-y-2.5 pt-1.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Check aria-hidden="true" className="size-[18px] text-accent" />
                Diagnóstico claro antes de reparar
              </li>
              <li className="flex items-center gap-2">
                <Check aria-hidden="true" className="size-[18px] text-accent" />
                Garantía de {site.warrantyDays}
              </li>
            </ul>
          </div>

          <div className="relative flex min-h-[380px] min-w-0 flex-[1_1_420px] items-center justify-center sm:min-h-[480px]">
            <div aria-hidden="true" className="absolute size-[440px] max-w-full rounded-full border border-[rgba(53,224,255,0.18)]" />
            <div aria-hidden="true" className="absolute size-[340px] max-w-[80%] rounded-full border border-dashed border-[rgba(30,155,255,0.25)]" />
            <LogoMark size={294} tone="dark" alt="Logo TecniFlow" priority className="relative -mt-16 scale-[0.6] sm:mt-0 sm:scale-100" />
            <RepairTracker className="absolute bottom-2 left-0 w-[270px]" />
            <div className="absolute top-9 right-1 hidden items-center gap-3 rounded-2xl border border-[rgba(120,170,255,0.2)] bg-[rgba(10,20,48,0.92)] px-4 py-3 sm:flex">
              <span className="grid size-10 place-items-center rounded-xl bg-[rgba(53,224,255,0.12)]">
                <Wrench aria-hidden="true" className="size-[22px] text-accent" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold">Mantenimiento</span>
                <span className="text-xs text-muted-foreground">Preventivo y correctivo</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICIO TÉCNICO */}
      <section
        id="servicio"
        aria-labelledby="srv-t"
        className="scroll-mt-4 border-y border-[rgba(120,170,255,0.1)] bg-section"
      >
        <div className="mx-auto flex max-w-[1240px] flex-col gap-14 px-5 py-14 sm:px-6 sm:py-[104px]">
          <div className="flex max-w-[640px] flex-col gap-2.5">
            <span className={eyebrow}>01 — Servicio técnico</span>
            <h2 id="srv-t" className={h2}>
              Lo dejamos como nuevo
            </h2>
            <p className="text-[17px] leading-relaxed text-muted-foreground">
              Te explicamos qué tiene tu equipo y cuánto cuesta antes de tocar nada.
            </p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
            {services.map((s) => (
              <ServiceCard key={s.slug} {...s} />
            ))}
          </div>
          <div className="flex flex-col gap-5">
            <h3 className="font-display text-[22px] font-semibold">Cómo funciona</h3>
            <ProcessSteps />
          </div>
        </div>
      </section>

      {/* TIENDA TECH */}
      <section
        id="tienda"
        aria-labelledby="shop-t"
        className="mx-auto max-w-[1240px] scroll-mt-4 px-5 py-14 sm:px-6 sm:py-[104px]"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-8">
          <div className="flex flex-col gap-2.5">
            <span className={eyebrow}>02 — Tienda tech</span>
            <h2 id="shop-t" className={h2}>
              Accesorios y repuestos
            </h2>
          </div>
          <TechStorePreview products={techProducts} />
        </div>
        <div className="mt-8 flex justify-center">
          <Link href="/tecnologia/tienda" className="flex items-center gap-2 py-2.5 font-semibold text-link hover:text-[#9BE7FF]">
            Ver toda la tienda <ArrowRight aria-hidden="true" className="size-[18px]" />
          </Link>
        </div>
      </section>

      {/* PUENTE A MODA */}
      <section className="mx-auto max-w-[1240px] px-5 pb-14 sm:px-6 sm:pb-[104px]">
        <Link
          href="/moda"
          className="flex flex-wrap items-center justify-between gap-5 rounded-[28px] bg-[#F4F7FB] px-6 py-8 text-[#0A1F5C] sm:px-10 sm:py-9"
        >
          <span className="flex flex-col gap-2">
            <span className="font-mono text-xs tracking-[1px] text-[#0B5FD6]">TECNIFLOW WEAR</span>
            <span className="font-display text-[26px] font-extrabold tracking-[-1px] sm:text-[32px]">
              También vestimos tu estilo
            </span>
          </span>
          <span className="flex h-[52px] items-center rounded-full bg-[#0A1F5C] px-6 font-semibold text-white">
            Ir a Ropa y Moda →
          </span>
        </Link>
      </section>

      {/* CONTACTO */}
      <section id="contacto" aria-labelledby="ct-t" className="scroll-mt-4 border-t border-[rgba(120,170,255,0.1)] bg-section">
        <div className="mx-auto flex max-w-[1240px] flex-wrap gap-12 px-5 py-14 sm:px-6 sm:py-[104px]">
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-[22px]">
            <span className={eyebrow}>03 — Agenda tu reparación</span>
            <h2 id="ct-t" className={h2}>
              Cuéntanos qué le pasa a tu equipo
            </h2>
            <p className="text-[17px] leading-relaxed text-muted-foreground">
              Te respondemos con un diagnóstico inicial y el horario para recibirlo.
            </p>
            <a
              href={whatsappLink("Hola, quiero agendar una reparación")}
              className="flex h-[52px] items-center gap-2.5 self-start rounded-[14px] border border-[rgba(53,224,255,0.35)] bg-tint px-[22px] font-semibold text-foreground"
            >
              <MessageCircle aria-hidden="true" className="size-5 text-accent" />
              Escribir por WhatsApp
            </a>
            <address className="flex flex-col gap-3.5 pt-2 text-[15px] text-soft not-italic">
              <span>{site.address}, {site.city}</span>
              <span>{settings.hours}</span>
              <a href={phoneHref} className="self-start hover:text-foreground">
                {site.phone}
              </a>
            </address>
          </div>
          <RepairForm className="min-w-0 flex-[1_1_440px]" />
        </div>
      </section>
    </main>
  );
}
