"use client";

import { useActionState } from "react";
import { subscribe, type NewsletterState } from "@/actions/newsletter";

export function NewsletterForm() {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribe, { status: "idle" });

  if (state.status === "ok") {
    return (
      <p role="status" className="flex-[1_1_380px] text-lg font-semibold">
        ¡Listo! Te avisamos cuando llegue el próximo drop.
      </p>
    );
  }

  return (
    <form action={action} noValidate className="flex flex-[1_1_380px] flex-wrap gap-2.5">
      <label className="flex flex-[1_1_220px] flex-col gap-1.5 text-[13px] font-semibold">
        Tu WhatsApp o correo
        <input
          name="contact"
          type="text"
          autoComplete="email"
          placeholder="Escríbelo aquí"
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? "nl-error" : undefined}
          className="h-[52px] rounded-full border-[1.5px] border-[#B9CDE6] bg-white px-5 text-[15px] font-normal text-foreground placeholder:text-[#5A6E96]"
        />
        {state.status === "error" && (
          <span id="nl-error" className="font-normal text-[#A3261A]">
            {state.message}
          </span>
        )}
      </label>
      <button
        type="submit"
        disabled={pending}
        className="mt-[22px] h-[52px] cursor-pointer self-start rounded-full bg-primary px-[26px] text-[15px] font-semibold text-primary-foreground disabled:opacity-70"
      >
        {pending ? "Enviando…" : "Suscribirme"}
      </button>
    </form>
  );
}
