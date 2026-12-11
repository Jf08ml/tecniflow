"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { formatPrice } from "@/data/catalog";
import type { ProductVariant } from "@/db/queries";
import { addToCart, useCart } from "@/lib/cart";
import { openCart } from "@/components/shop/CartSheet";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = {
  store: "tech" | "moda";
  slug: string;
  name: string;
  image: string | null;
  variants: ProductVariant[];
};

const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];

/** Si todas las variantes tienen talla y color se eligen por separado; si no, por su nombre. */
export function PurchaseBox({ store, slug, name, image, variants }: Props) {
  const colors = unique(variants.map((v) => v.color));
  const sizes = unique(variants.map((v) => v.size));
  const byColorSize = variants.every((v) => v.color && v.size) && (colors.length > 1 || sizes.length > 1);

  const firstAvailable = variants.find((v) => v.stock > 0) ?? variants[0];
  const [color, setColor] = useState(firstAvailable?.color ?? null);
  const [size, setSize] = useState(firstAvailable?.size ?? null);
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const cart = useCart();

  const variant = byColorSize
    ? variants.find((v) => v.color === color && v.size === size)
    : variants.find((v) => v.id === variantId);
  const inCart = cart.find((i) => i.variantId === variant?.id)?.qty ?? 0;
  const canAddMore = variant ? variant.stock - inCart : 0;
  const isTech = store === "tech";
  const radius = isTech ? "rounded-xl" : "rounded-full";

  function pick(update: () => void) {
    update();
    setQty(1);
    setAdded(false);
  }

  function chooseColor(c: string) {
    pick(() => {
      setColor(c);
      // Si la talla elegida no existe o está agotada en ese color, se pasa a la primera disponible.
      const same = variants.find((v) => v.color === c && v.size === size && v.stock > 0);
      if (!same) setSize(variants.find((v) => v.color === c && v.stock > 0)?.size ?? size);
    });
  }

  function add() {
    if (!variant || variant.price === null) return;
    addToCart(
      {
        variantId: variant.id,
        store,
        productSlug: slug,
        name,
        variantLabel: variants.length > 1 ? variant.label : "",
        price: variant.price,
        image,
        maxQty: variant.stock,
      },
      qty,
    );
    setAdded(true);
    setQty(1);
  }

  const option = (active: boolean, disabled: boolean) =>
    cn(
      "min-h-11 min-w-11 cursor-pointer border px-4 text-[15px] font-medium",
      radius,
      active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-foreground",
      disabled && "cursor-not-allowed line-through opacity-45",
    );

  return (
    <div className="flex flex-col gap-5">
      <p className="font-display text-[28px] font-bold">
        {variant?.price != null ? formatPrice(variant.price) : "Precio por confirmar"}
      </p>

      {byColorSize ? (
        <>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-sm font-semibold">
              Color: <span className="font-normal text-muted-foreground">{color}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => {
                const soldOut = !variants.some((v) => v.color === c && v.stock > 0);
                return (
                  <button key={c} type="button" aria-pressed={c === color} onClick={() => chooseColor(c)} className={option(c === color, soldOut)}>
                    {c}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-sm font-semibold">Talla</legend>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => {
                const v = variants.find((x) => x.color === color && x.size === s);
                const soldOut = !v || v.stock === 0;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={s === size}
                    disabled={soldOut}
                    aria-label={soldOut ? `${s}, agotada` : s}
                    onClick={() => pick(() => setSize(s))}
                    className={option(s === size, soldOut)}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </>
      ) : (
        variants.length > 1 && (
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-sm font-semibold">Opción</legend>
            <div className="flex flex-wrap gap-2">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={v.id === variantId}
                  disabled={v.stock === 0}
                  aria-label={v.stock === 0 ? `${v.label}, agotado` : v.label}
                  onClick={() => pick(() => setVariantId(v.id))}
                  className={option(v.id === variantId, v.stock === 0)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </fieldset>
        )
      )}

      <StockNote variant={variant} />

      {variant && variant.price === null ? (
        <a
          href={whatsappLink(`Hola, quiero saber el precio de ${name}${variants.length > 1 ? ` (${variant.label})` : ""}.`)}
          className={cn("flex h-[54px] items-center justify-center bg-primary px-7 text-base font-semibold text-primary-foreground", radius)}
        >
          Preguntar precio por WhatsApp
        </a>
      ) : (
        <div className="flex flex-wrap gap-3">
          <div className={cn("flex h-[54px] items-center border border-input bg-card", radius)}>
            <button
              type="button"
              aria-label="Quitar uno"
              disabled={qty <= 1}
              onClick={() => setQty((q) => q - 1)}
              className="grid size-[52px] cursor-pointer place-items-center disabled:opacity-40"
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <span aria-live="polite" aria-label={`Cantidad: ${qty}`} className="w-8 text-center font-semibold">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Agregar uno"
              disabled={qty >= canAddMore}
              onClick={() => setQty((q) => q + 1)}
              className="grid size-[52px] cursor-pointer place-items-center disabled:opacity-40"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={add}
            disabled={!variant || canAddMore <= 0}
            className={cn(
              "flex h-[54px] flex-1 cursor-pointer items-center justify-center gap-2 bg-primary px-7 text-base font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50",
              radius,
            )}
          >
            {!variant || variant.stock === 0 ? "Agotado" : canAddMore <= 0 ? "Ya tienes todo el stock" : "Agregar al carrito"}
          </button>
        </div>
      )}

      <p aria-live="polite" className="min-h-6 text-[15px]">
        {added && (
          <span className="flex flex-wrap items-center gap-2">
            <Check aria-hidden="true" className="size-[18px] text-accent" />
            Agregado al carrito.
            <button type="button" onClick={openCart} className="cursor-pointer font-semibold underline underline-offset-4">
              Ver carrito
            </button>
          </span>
        )}
      </p>
    </div>
  );
}

function StockNote({ variant }: { variant: ProductVariant | undefined }) {
  if (!variant) return <p className="text-sm text-muted-foreground">Esta combinación no está disponible.</p>;
  if (variant.stock === 0) return <p className="text-sm font-medium text-muted-foreground">Agotado por ahora.</p>;
  if (variant.lowStock)
    return (
      <p className="text-sm font-medium text-accent">
        {variant.stock === 1 ? "¡Última unidad!" : `Quedan ${variant.stock} unidades.`}
      </p>
    );
  return <p className="text-sm text-muted-foreground">Disponible.</p>;
}
