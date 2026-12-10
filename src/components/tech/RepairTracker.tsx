import { cn } from "@/lib/utils";

export const repairSteps = ["Recibido", "Diagnóstico", "Reparación", "Listo"] as const;

/**
 * Tarjeta "Tu equipo #TF-0000" con 4 pasos. `current` es el índice del paso en
 * curso (0 a 3); 4 = entregado, todos los pasos hechos.
 */
export function RepairTracker({
  code = "TF-0000",
  current = 2,
  className,
}: {
  code?: string;
  current?: number;
  className?: string;
}) {
  const status =
    current >= repairSteps.length
      ? "Entregado"
      : current === repairSteps.length - 1
        ? "Listo para recoger"
        : `En ${repairSteps[current].toLowerCase()}`;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[18px] border border-[rgba(120,170,255,0.2)] bg-[rgba(10,20,48,0.92)] px-[18px] py-4",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-muted-foreground">Tu equipo</span>
        <span className="font-mono text-xs text-accent">#{code}</span>
      </div>
      <div className="font-display text-base font-semibold">{status}</div>
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Progreso de la reparación">
        {repairSteps.map((step, i) => (
          <li key={step} className="flex flex-col gap-2">
            <span
              aria-hidden="true"
              className={cn("h-1.5 rounded", i < current ? "bg-sky" : i === current ? "bg-accent" : "bg-track")}
            />
            <span className="text-[11px] text-muted-foreground">
              {step}
              <span className="sr-only">{i < current ? " (hecho)" : i === current ? " (en curso)" : ""}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
