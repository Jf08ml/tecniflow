"use client";

import { useActionState } from "react";
import { Search } from "lucide-react";
import { findOrder, type TrackFormState } from "@/actions/repairs";
import { cn } from "@/lib/utils";

export function TrackForm({ defaultValue, className }: { defaultValue?: string; className?: string }) {
  const [state, action, pending] = useActionState<TrackFormState, FormData>(findOrder, {});
  return (
    <form action={action} noValidate className={cn("flex flex-col gap-2", className)}>
      <label htmlFor="track-code" className="text-sm font-medium text-soft">
        Código de seguimiento
      </label>
      <div className="flex flex-wrap gap-2.5">
        <input
          id="track-code"
          name="code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="TF-0012"
          defaultValue={state.value ?? defaultValue}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "track-err" : undefined}
          className="h-12 min-w-0 flex-[1_1_180px] rounded-xl border border-input bg-section px-3.5 font-mono text-[15px] text-foreground uppercase placeholder:text-[#8FA6D3] aria-invalid:border-[#FF8A7A]"
        />
        <button
          type="submit"
          disabled={pending}
          className="flex h-12 cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-70"
        >
          <Search aria-hidden="true" className="size-[18px]" />
          {pending ? "Buscando…" : "Consultar"}
        </button>
      </div>
      {state.error && (
        <span id="track-err" className="text-[13px] text-[#FFB4A8]">
          {state.error}
        </span>
      )}
    </form>
  );
}
