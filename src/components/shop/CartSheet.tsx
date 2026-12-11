"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatPrice, productHref } from "@/data/catalog";
import { cartCount, cartTotal, removeFromCart, setQty, useCart } from "@/lib/cart";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const OPEN_EVENT = "tecniflow:abrir-carrito";

/** Abre el carrito desde cualquier parte (p. ej. "Ver carrito" en la ficha). */
export function openCart() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Botón del encabezado con el número de unidades y el carrito en un panel lateral. */
export function CartButton({ theme, className }: { theme: "tech" | "moda"; className: string }) {
  const [open, setOpen] = useState(false);
  const items = useCart();
  const count = cartCount(items);
  const isTech = theme === "tech";
  const radius = isTech ? "rounded-xl" : "rounded-full";

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count ? `Carrito, ${count} ${count === 1 ? "producto" : "productos"}` : "Carrito"}
        className={cn("relative grid size-11 cursor-pointer place-items-center", className)}
      >
        <ShoppingBag aria-hidden="true" className="size-5" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#35E0FF] px-1 text-[11px] font-bold text-[#04122E]"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      <SheetContent
        side="right"
        showCloseButton={false}
        data-theme={theme}
        className="w-full gap-0 border-0 bg-background p-0 text-foreground sm:max-w-[420px]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex flex-col">
            <SheetTitle className="font-display text-[22px] font-bold text-foreground">Tu carrito</SheetTitle>
            <SheetDescription className="text-sm text-muted-foreground">
              {count ? `${count} ${count === 1 ? "producto" : "productos"}` : "Todavía está vacío"}
            </SheetDescription>
          </div>
          <SheetClose aria-label="Cerrar carrito" className={cn("grid size-11 cursor-pointer place-items-center border border-input bg-card", radius)}>
            <X aria-hidden="true" className="size-5" />
          </SheetClose>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag aria-hidden="true" className="size-10 text-muted-foreground" />
            <p className="text-muted-foreground">Agrega productos desde la tienda de tecnología o de ropa.</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link href="/tecnologia/tienda" onClick={() => setOpen(false)} className={cn("flex h-11 items-center border border-input bg-card px-4 font-semibold", radius)}>
                Tienda tech
              </Link>
              <Link href="/moda" onClick={() => setOpen(false)} className={cn("flex h-11 items-center border border-input bg-card px-4 font-semibold", radius)}>
                Ropa y Moda
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-3.5">
                  <Link
                    href={productHref(item.store, item.productSlug)}
                    onClick={() => setOpen(false)}
                    className="photo-slot relative size-20 shrink-0 overflow-hidden rounded-xl"
                  >
                    {item.image && <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Link
                      href={productHref(item.store, item.productSlug)}
                      onClick={() => setOpen(false)}
                      className="text-[15px] leading-snug font-semibold text-foreground"
                    >
                      {item.name}
                    </Link>
                    {item.variantLabel && <span className="text-[13px] text-muted-foreground">{item.variantLabel}</span>}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <div className={cn("flex items-center border border-input bg-card", radius)}>
                        <button
                          type="button"
                          aria-label={`Quitar una unidad de ${item.name}`}
                          onClick={() => setQty(item.variantId, item.qty - 1)}
                          className="grid size-11 cursor-pointer place-items-center"
                        >
                          {item.qty === 1 ? <Trash2 aria-hidden="true" className="size-4" /> : <Minus aria-hidden="true" className="size-4" />}
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                        <button
                          type="button"
                          aria-label={`Agregar una unidad de ${item.name}`}
                          disabled={item.qty >= item.maxQty}
                          onClick={() => setQty(item.variantId, item.qty + 1)}
                          className="grid size-11 cursor-pointer place-items-center disabled:opacity-40"
                        >
                          <Plus aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                      <span className="font-semibold whitespace-nowrap">{formatPrice(item.price * item.qty)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Eliminar ${item.name} del carrito`}
                    onClick={() => removeFromCart(item.variantId)}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center self-start text-muted-foreground hover:text-foreground"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3 border-t border-border px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-display text-[22px] font-bold">{formatPrice(cartTotal(items))}</span>
              </div>
              <p className="text-[13px] text-muted-foreground">El costo del envío te lo confirmamos por WhatsApp. Recoger en el local no tiene costo.</p>
              <Link
                href="/pedido"
                onClick={() => setOpen(false)}
                className={cn("flex h-[52px] items-center justify-center bg-primary font-semibold text-primary-foreground", radius)}
              >
                Hacer pedido
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
