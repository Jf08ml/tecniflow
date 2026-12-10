"use client";

import { startTransition, useActionState, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { loginStep, requestPasswordReset, type ForgotState, type LoginState } from "@/actions/auth";
import { FormAlert, inputCls, linkBtn, primaryBtn } from "@/components/admin/AuthLayout";
import { OtpInput } from "@/components/admin/OtpInput";

const h1 = "font-display text-[28px] font-bold tracking-[-0.5px] sm:text-[30px]";

/**
 * Paso 1: correo + contraseña. Paso 2: código de 6 dígitos que llega al correo.
 * "¿La olvidaste?" abre la recuperación por enlace.
 */
export function LoginFlow({ notice }: { notice?: string }) {
  const [forgot, setForgot] = useState(false);
  const [state, action, pending] = useActionState<LoginState, FormData>(loginStep, { step: "password" });

  if (forgot) return <ForgotPassword onBack={() => setForgot(false)} />;
  if (state.step === "code") return <CodeStep state={state} action={action} pending={pending} />;
  return <PasswordStep state={state} action={action} pending={pending} notice={notice} onForgot={() => setForgot(true)} />;
}

function PasswordStep({
  state,
  action,
  pending,
  notice,
  onForgot,
}: {
  state: Extract<LoginState, { step: "password" }>;
  action: (fd: FormData) => void;
  pending: boolean;
  notice?: string;
  onForgot: () => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-[18px]">
      <input type="hidden" name="intent" value="password" />
      <div className="mb-1.5 flex flex-col gap-1.5">
        <h1 className={h1}>Iniciar sesión</h1>
        <p className="text-[15px] text-muted-foreground">Acceso solo para el equipo de TecniFlow.</p>
      </div>
      {notice && !state.error && <FormAlert tone="ok">{notice}</FormAlert>}
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Correo
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          placeholder="nombre@correo.com"
          defaultValue={state.email}
          className={inputCls}
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="tf-pass" className="text-sm font-medium">
            Contraseña
          </label>
          <button type="button" onClick={onForgot} className={`${linkBtn} text-[13px]`}>
            ¿La olvidaste?
          </button>
        </div>
        <div className="relative">
          <input
            id="tf-pass"
            name="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Tu contraseña"
            className={`${inputCls} pr-14`}
          />
          <button
            type="button"
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setShow(!show)}
            className="absolute top-[3px] right-[3px] grid size-11 cursor-pointer place-items-center rounded-[10px] text-muted-foreground"
          >
            {show ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          </button>
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-2.5 text-sm">
        <input name="remember" type="checkbox" className="size-5 accent-[#1E6BFF]" />
        Mantener sesión iniciada en este equipo
      </label>
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <button type="submit" disabled={pending} className={primaryBtn}>
        {pending ? "Revisando…" : "Ingresar"}
      </button>
      <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <Lock aria-hidden="true" className="size-4 shrink-0" />
        Si no tienes cuenta, pídele una invitación al Superadmin.
      </p>
    </form>
  );
}

function CodeStep({
  state,
  action,
  pending,
}: {
  state: Extract<LoginState, { step: "code" }>;
  action: (fd: FormData) => void;
  pending: boolean;
}) {
  return (
    <form action={action} className="flex flex-col gap-[18px]">
      <button
        type="button"
        onClick={() => {
          const fd = new FormData();
          fd.set("intent", "back");
          startTransition(() => action(fd));
        }}
        className={`${linkBtn} self-start`}
      >
        ← Volver
      </button>
      <div className="flex flex-col gap-1.5">
        <h1 className={h1}>Verifica que eres tú</h1>
        <p className="text-[15px] leading-normal text-muted-foreground">
          Te enviamos un código de 6 dígitos a <strong className="text-foreground">{state.email}</strong>. Así protegemos el stock
          y los datos de tus clientes.
        </p>
      </div>
      <OtpInput name="code" invalid={!!state.error} />
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state.notice && <FormAlert tone="ok">{state.notice}</FormAlert>}
      <button type="submit" name="intent" value="code" disabled={pending} className={primaryBtn}>
        {pending ? "Verificando…" : "Verificar y entrar"}
      </button>
      <p className="text-sm text-muted-foreground">
        ¿No te llegó?{" "}
        <button type="submit" name="intent" value="resend" formNoValidate disabled={pending} className={linkBtn}>
          Reenviar código
        </button>
      </p>
    </form>
  );
}

function ForgotPassword({ onBack }: { onBack: () => void }) {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestPasswordReset, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-[18px]">
      <button type="button" onClick={onBack} className={`${linkBtn} self-start`}>
        ← Volver
      </button>
      <div className="flex flex-col gap-1.5">
        <h1 className={h1}>Recupera tu acceso</h1>
        <p className="text-[15px] leading-normal text-muted-foreground">
          Escribe tu correo y te enviamos un enlace para crear una contraseña nueva.
        </p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Correo
        <input name="email" type="email" required autoComplete="email" placeholder="nombre@correo.com" className={inputCls} />
      </label>
      <button type="submit" disabled={pending} className={`${primaryBtn} bg-[#0A1F5C]`}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </button>
      {state.status === "sent" && (
        <FormAlert tone="ok">Listo. Si el correo está registrado, te llegará el enlace en unos minutos.</FormAlert>
      )}
      {state.status === "error" && <FormAlert tone="error">{state.message}</FormAlert>}
    </form>
  );
}
