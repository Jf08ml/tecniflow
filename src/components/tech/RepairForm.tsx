"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { requestRepair, type RepairFormState } from "@/actions/repairs";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const field =
  "rounded-xl border border-input bg-section px-3.5 text-[15px] text-foreground placeholder:text-[#8FA6D3] aria-invalid:border-[#FF8A7A]";
const labelCls = "flex flex-col gap-2 text-sm font-medium text-soft";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} className="text-[13px] font-normal text-[#FFB4A8]">
      {message}
    </span>
  );
}

export function RepairForm({ className }: { className?: string }) {
  const [state, action, pending] = useActionState<RepairFormState, FormData>(requestRepair, { status: "idle" });

  if (state.status === "ok") {
    return (
      <div
        role="status"
        className={cn("flex flex-col items-start gap-4 rounded-[26px] border border-border bg-card p-8", className)}
      >
        <CheckCircle2 aria-hidden="true" className="size-8 text-accent" />
        <h3 className="font-display text-2xl font-bold">¡Listo, {state.name}!</h3>
        <p className="text-muted-foreground">
          Recibimos tu solicitud. Te escribimos por WhatsApp con un diagnóstico inicial y el horario para recibir tu
          equipo.
        </p>
        {state.code && (
          <>
            <div className="flex flex-col gap-1 rounded-2xl border border-[rgba(53,224,255,0.35)] bg-tint px-5 py-4">
              <span className="text-[13px] text-muted-foreground">Tu código de seguimiento</span>
              <span className="font-mono text-2xl font-semibold tracking-[1px] text-accent">{state.code}</span>
            </div>
            <p className="text-sm text-muted-foreground">Guárdalo: con él puedes ver en qué va tu reparación.</p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/tecnologia/seguimiento/${state.code}`}
                className="flex h-12 items-center rounded-[14px] bg-primary px-5 font-semibold text-primary-foreground"
              >
                Ver el estado
              </Link>
              <a
                href={whatsappLink(`Hola, acabo de solicitar una reparación. Mi código es ${state.code}`)}
                className="flex h-12 items-center gap-2 rounded-[14px] border border-[rgba(53,224,255,0.35)] px-5 font-semibold text-foreground"
              >
                <MessageCircle aria-hidden="true" className="size-5 text-accent" />
                Enviar por WhatsApp
              </a>
            </div>
          </>
        )}
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" || state.status === "failed" ? state.values : {};

  return (
    <form
      action={action}
      noValidate
      className={cn("flex flex-col gap-[18px] rounded-[26px] border border-[rgba(120,170,255,0.16)] bg-card p-6 sm:p-8", className)}
    >
      {/* Campo trampa para bots: oculto para personas y lectores de pantalla. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          No llenar
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        <label className={labelCls}>
          Nombre
          <input
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Tu nombre"
            defaultValue={values.name}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "err-name" : undefined}
            className={cn(field, "h-12")}
          />
          <FieldError id="err-name" message={errors.name} />
        </label>
        <label className={labelCls}>
          WhatsApp
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="Tu número"
            defaultValue={values.phone}
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "err-phone" : undefined}
            className={cn(field, "h-12")}
          />
          <FieldError id="err-phone" message={errors.phone} />
        </label>
      </div>
      <label className={labelCls}>
        Tipo de equipo
        <select
          name="deviceType"
          defaultValue={values.deviceType || "portatil"}
          aria-invalid={!!errors.deviceType}
          className={cn(field, "h-12 px-3")}
        >
          <option value="portatil">Portátil</option>
          <option value="pc">PC de escritorio</option>
          <option value="consola">Consola</option>
          <option value="otro">Otro</option>
        </select>
        <FieldError id="err-device" message={errors.deviceType} />
      </label>
      <label className={labelCls}>
        ¿Qué le pasa?
        <textarea
          name="issue"
          rows={4}
          placeholder="Ej: el portátil se calienta y se apaga solo"
          defaultValue={values.issue}
          aria-invalid={!!errors.issue}
          aria-describedby={errors.issue ? "err-issue" : undefined}
          className={cn(field, "resize-y py-3")}
        />
        <FieldError id="err-issue" message={errors.issue} />
      </label>
      {state.status === "failed" && (
        <p role="alert" className="text-sm text-[#FFB4A8]">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-[54px] cursor-pointer rounded-[14px] bg-primary text-base font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Enviando…" : "Solicitar diagnóstico"}
      </button>
    </form>
  );
}
