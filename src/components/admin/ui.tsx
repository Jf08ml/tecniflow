import { cn } from "@/lib/utils";

/** Piezas compartidas del panel (tema admin). */

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[26px] font-bold tracking-[-0.5px] sm:text-[30px]">{title}</h1>
        <p className="text-[15px] text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </div>
  );
}

export const btn = {
  primary:
    "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-[18px] text-sm font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-60",
  dark: "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0A1F5C] px-5 text-sm font-semibold text-white disabled:opacity-60",
  outline:
    "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-input bg-white px-4 text-sm font-semibold text-foreground disabled:opacity-60",
  soft: "flex h-9 cursor-pointer items-center rounded-[10px] bg-[#EEF2F8] px-3 text-[13px] font-semibold text-foreground hover:bg-[#E3E9F3]",
  danger:
    "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#F5C2B8] bg-white px-4 text-sm font-semibold text-[#A3261A] hover:bg-[#FFF1EE] disabled:opacity-60",
};

export const field = {
  label: "flex flex-col gap-1.5 text-sm font-medium",
  input:
    "h-[46px] w-full rounded-xl border border-input bg-white px-3.5 text-[15px] text-foreground placeholder:text-[#7A8AAA]",
  select: "h-[46px] w-full rounded-xl border border-input bg-white px-2.5 text-[15px] text-foreground",
  textarea: "w-full rounded-xl border border-input bg-white px-3.5 py-3 text-[15px] text-foreground",
  check: "flex min-h-11 items-center gap-2.5 text-sm",
  checkbox: "size-5 accent-[#1E6BFF]",
};

/**
 * Esqueleto de carga de una página del panel. Cada página envuelve en
 * <Suspense fallback={<PageSkeleton />}> la parte que lee sesión y datos: Next
 * exige el límite dentro de la página para que las navegaciones sean
 * instantáneas, también las que solo cambian ?parámetros.
 */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="flex animate-pulse flex-col gap-5">
      <div className="h-9 w-56 rounded-lg bg-[#DCE4F0]" />
      <div className="h-5 w-96 max-w-full rounded bg-[#E3E9F3]" />
      <div className="h-64 rounded-[20px] bg-white" />
    </div>
  );
}

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-[20px] border border-border bg-white", className)} {...props} />;
}

export function StockBadge({ stock, threshold }: { stock: number; threshold: number }) {
  if (stock === 0) return <span className="rounded-full bg-[#1F2B45] px-2.5 py-1 text-xs font-semibold text-white">Agotado</span>;
  if (stock <= threshold)
    return <span className="rounded-full bg-warn-bg px-2.5 py-1 text-xs font-semibold text-warn">Stock bajo</span>;
  return <span className="rounded-full bg-ok-bg px-2.5 py-1 text-xs font-semibold text-ok">Disponible</span>;
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex h-[30px] w-[52px] shrink-0 cursor-pointer rounded-full p-[3px] transition-colors disabled:cursor-wait",
        checked ? "justify-end bg-primary" : "justify-start bg-[#8A97B0]",
      )}
    >
      <span className="size-6 rounded-full bg-white" />
    </button>
  );
}
