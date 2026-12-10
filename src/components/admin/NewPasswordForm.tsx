"use client";

import { useActionState } from "react";
import { setNewPassword, type NewPasswordState } from "@/actions/auth";
import { FormAlert, inputCls, primaryBtn } from "@/components/admin/AuthLayout";

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(setNewPassword, {});
  return (
    <form action={action} className="flex flex-col gap-[18px]">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Contraseña nueva
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputCls} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Repite la contraseña
        <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={inputCls} />
      </label>
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <button type="submit" disabled={pending} className={primaryBtn}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
