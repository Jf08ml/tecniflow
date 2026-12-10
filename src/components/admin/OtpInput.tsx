"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

const LENGTH = 6;

/**
 * Seis casillas para el código. Pegar el código completo lo reparte; Retroceso
 * vuelve a la casilla anterior. El valor viaja en un input oculto con `name`.
 */
export function OtpInput({ name, invalid }: { name: string; invalid?: boolean }) {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function fill(start: number, text: string) {
    const clean = text.replace(/\D/g, "").slice(0, LENGTH - start);
    if (!clean) return;
    const next = [...digits];
    for (let i = 0; i < clean.length; i++) next[start + i] = clean[i];
    setDigits(next);
    refs.current[Math.min(start + clean.length, LENGTH - 1)]?.focus();
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Código de verificación</legend>
      <input type="hidden" name={name} value={digits.join("")} />
      <div className="grid grid-cols-6 gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            autoFocus={i === 0}
            maxLength={LENGTH}
            aria-label={`Dígito ${i + 1}`}
            aria-invalid={invalid}
            value={d}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "") {
                const next = [...digits];
                next[i] = "";
                setDigits(next);
              } else fill(i, v.length > 1 && d ? v.replace(d, "") : v);
            }}
            onPaste={(e) => {
              e.preventDefault();
              fill(i, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < LENGTH - 1) refs.current[i + 1]?.focus();
            }}
            className={cn(
              "h-14 w-full min-w-0 rounded-xl border bg-white text-center font-mono text-[22px] text-foreground focus:border-[1.5px] focus:border-primary",
              invalid ? "border-[#C2410C]" : "border-input",
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}
