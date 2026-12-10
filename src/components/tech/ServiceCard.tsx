import { Code, Cog, Gamepad2, Laptop } from "lucide-react";
import type { ServiceIcon } from "@/data/catalog";
import { site } from "@/lib/site";

const icons = { laptop: Laptop, gamepad: Gamepad2, cog: Cog, code: Code } satisfies Record<ServiceIcon, unknown>;

export function ServiceCard({ name, description, icon }: { name: string; description: string; icon: ServiceIcon }) {
  const Icon = icons[icon];
  return (
    <div className="flex items-start gap-4 rounded-[18px] border border-[rgba(120,170,255,0.12)] bg-card p-[22px]">
      <Icon aria-hidden="true" className="size-[26px] shrink-0 text-sky" strokeWidth={2} />
      <div>
        <h3 className="text-[17px] font-semibold">{name}</h3>
        <p className="mt-1 text-sm leading-normal text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

const steps = [
  { title: "Agenda o trae tu equipo", text: "Escríbenos por WhatsApp o reserva aquí." },
  { title: "Diagnóstico", text: "Revisamos la falla y te damos el precio." },
  { title: "Reparación", text: "Solo con tu aprobación. Te avisamos el avance." },
  { title: "Entrega con garantía", text: `Lo recoges probado y con garantía de ${site.warrantyDays}.` },
];

export function ProcessSteps() {
  return (
    <ol className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
      {steps.map((s, i) => (
        <li key={s.title} className="flex flex-col gap-2.5 rounded-[18px] border border-border p-6">
          <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
          <span className="text-lg font-semibold">{s.title}</span>
          <span className="text-[15px] leading-normal text-muted-foreground">{s.text}</span>
        </li>
      ))}
    </ol>
  );
}
