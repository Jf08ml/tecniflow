/** Estilos y avisos de los formularios de acceso. Sin dependencias de servidor: los usan componentes de cliente. */

export const inputCls =
  "h-[50px] w-full rounded-xl border border-input bg-white px-3.5 text-[15px] text-foreground placeholder:text-[#7A8AAA] aria-invalid:border-[#C2410C]";
export const primaryBtn =
  "flex h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-70";
export const linkBtn = "cursor-pointer py-2 text-sm font-semibold text-link hover:text-foreground";

export function FormAlert({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "rounded-xl bg-warn-bg px-4 py-3.5 text-sm font-medium text-warn"
          : "rounded-xl bg-ok-bg px-4 py-3.5 text-sm font-medium text-ok"
      }
    >
      {children}
    </p>
  );
}
