"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type NavLink = { href: string; label: string };

/**
 * Menú de pantalla completa en celular. El Sheet (Base UI) atrapa el foco y se
 * cierra con Esc; al tocar un enlace también se cierra.
 */
export function MobileMenu({
  theme,
  links,
  jump,
}: {
  theme: "tech" | "moda";
  links: NavLink[];
  jump: NavLink & { className: string };
}) {
  const [open, setOpen] = useState(false);
  const isTech = theme === "tech";
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Abrir menú"
        className={cn(
          "grid size-11 cursor-pointer place-items-center lg:hidden",
          isTech ? "rounded-xl bg-primary text-primary-foreground" : "rounded-full bg-primary text-primary-foreground",
        )}
      >
        <Menu aria-hidden="true" className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        data-theme={theme}
        className="h-svh gap-2 border-0 bg-background px-6 pt-4 pb-8 text-foreground"
      >
        <div className="mb-5 flex h-[52px] items-center justify-between">
          <SheetTitle className="font-mono text-xs font-medium tracking-[1px] text-accent">MENÚ</SheetTitle>
          <SheetClose
            aria-label="Cerrar menú"
            className={cn(
              "grid size-11 cursor-pointer place-items-center border border-input bg-card",
              isTech ? "rounded-xl" : "rounded-full",
            )}
          >
            <X aria-hidden="true" className="size-5" />
          </SheetClose>
        </div>
        <nav aria-label="Menú" className="flex flex-1 flex-col gap-2">
          {links.map((l) => (
            <Link
              key={l.href + l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="border-b border-border py-2.5 font-display text-[30px] font-bold text-foreground"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href={jump.href}
            onClick={() => setOpen(false)}
            className={cn("mt-auto flex h-14 items-center justify-center rounded-full text-base font-bold", jump.className)}
          >
            {jump.label}
          </Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
