import type { Metadata } from "next";
import Link from "next/link";
import { TrackForm } from "@/components/tech/TrackForm";

export const metadata: Metadata = {
  title: "Consulta tu reparación",
  description: "Escribe tu código de seguimiento y mira en qué va la reparación de tu equipo.",
  alternates: { canonical: "/tecnologia/seguimiento" },
};

export default function SeguimientoPage() {
  return (
    <main className="mx-auto flex max-w-[640px] flex-col gap-6 px-5 py-12 sm:px-6 sm:py-20">
      <span className="font-mono text-[13px] text-accent">Seguimiento</span>
      <h1 className="font-display text-[36px] font-bold tracking-[-1px] sm:text-[44px]">¿En qué va mi equipo?</h1>
      <p className="text-[17px] leading-relaxed text-muted-foreground">
        Escribe el código que te dimos al recibir tu solicitud (empieza por TF-).
      </p>
      <TrackForm className="rounded-[22px] border border-[rgba(120,170,255,0.16)] bg-card p-6" />
      <p className="text-sm text-muted-foreground">
        ¿Aún no tienes código?{" "}
        <Link href="/tecnologia/agendar" className="font-semibold text-accent underline-offset-4 hover:underline">
          Agenda tu reparación
        </Link>
      </p>
    </main>
  );
}
