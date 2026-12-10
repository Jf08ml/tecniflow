import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { Year } from "@/components/site/Year";
import { areaLabels, allAreas } from "@/lib/auth/permissions";

/** Panel de marca a la izquierda + formulario a la derecha (inicio de sesión y nueva contraseña). */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-wrap">
      <section
        aria-label="TecniFlow"
        className="relative flex min-h-[320px] flex-[1_1_460px] flex-col justify-between gap-10 overflow-hidden bg-[#040A1C] px-6 py-8 text-[#EAF2FF] sm:min-h-[420px] sm:px-12 sm:py-10"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgba(120,170,255,0.16)_1px,transparent_1.5px)] bg-[length:28px_28px]" />
        <div
          aria-hidden="true"
          className="absolute -bottom-65 -left-40 size-[640px] rounded-full bg-[radial-gradient(circle,rgba(30,155,255,0.26),rgba(4,10,28,0)_65%)]"
        />
        <Link href="/" className="relative flex items-center gap-2.5 text-[#EAF2FF]">
          <Wordmark className="text-[22px]" />
          <span className="rounded-md border border-[rgba(53,224,255,0.35)] px-[7px] py-[3px] font-mono text-[11px] text-[#35E0FF]">ADMIN</span>
        </Link>
        <div className="relative flex flex-col items-start gap-7">
          <LogoMark size={235} tone="dark" alt="Logo TecniFlow" className="hidden sm:block" />
          <p className="font-display text-[clamp(30px,3.6vw,52px)] leading-[1.05] font-extrabold tracking-[-1.5px]">
            Todo tu negocio,
            <br />
            en un solo <span className="text-[#1E9BFF]">flow</span>.
          </p>
          <ul className="flex flex-wrap gap-2">
            {allAreas.map((a) => (
              <li key={a} className="rounded-full border border-[rgba(120,170,255,0.3)] px-3 py-2 text-[13px] text-[#C4D3F0]">
                {areaLabels[a]}
              </li>
            ))}
          </ul>
        </div>
        <span className="relative text-[13px] text-[#8FA6D3]">
          © <Year /> TecniFlow
        </span>
      </section>
      <main className="flex flex-[1_1_460px] items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}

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
