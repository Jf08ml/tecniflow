import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { RepairForm } from "@/components/tech/RepairForm";
import { ProcessSteps } from "@/components/tech/ServiceCard";
import { getStoreSettings } from "@/db/queries";
import { phoneHref, site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Agenda tu reparación",
  description: "Cuéntanos qué le pasa a tu equipo y te respondemos con un diagnóstico inicial y el horario para recibirlo.",
  alternates: { canonical: "/tecnologia/agendar" },
};

export default async function AgendarPage() {
  const { hours } = await getStoreSettings();
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-16 px-5 py-12 sm:px-6 sm:py-20">
      <div className="flex flex-wrap gap-12">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-[22px]">
          <span className="font-mono text-[13px] text-accent">Agenda tu reparación</span>
          <h1 className="font-display text-[36px] font-bold tracking-[-1px] sm:text-[48px]">
            Cuéntanos qué le pasa a tu equipo
          </h1>
          <p className="text-[17px] leading-relaxed text-muted-foreground">
            Te respondemos con un diagnóstico inicial y el horario para recibirlo. Solo reparamos con tu aprobación.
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
            <span>{hours}</span>
            <a href={phoneHref} className="self-start hover:text-foreground">
              {site.phone}
            </a>
          </address>
        </div>
        <RepairForm className="min-w-0 flex-[1_1_440px]" />
      </div>
      <section aria-labelledby="como-t" className="flex flex-col gap-5">
        <h2 id="como-t" className="font-display text-[22px] font-semibold">
          Cómo funciona
        </h2>
        <ProcessSteps />
      </section>
    </main>
  );
}
