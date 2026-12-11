"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, MessageCircle, ShoppingBag } from "lucide-react";
import { placeOrder, refreshCart, type PlaceOrderState } from "@/actions/orders";
import { formatPrice, productHref } from "@/data/catalog";
import { cartTotal, clearCart, readCart, replaceCart, useCart } from "@/lib/cart";
import { deliveries, deliveryHints, deliveryLabels, type Delivery } from "@/lib/orders";
import { site, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const labelCls = "flex flex-col gap-1.5 text-sm font-semibold";
const input =
  "h-12 w-full rounded-2xl border border-input bg-white px-4 text-[15px] font-normal text-foreground placeholder:text-[#7A8AAA] aria-invalid:border-[#C0392B]";

export function CheckoutForm() {
  const items = useCart();
  const [state, action, pending] = useActionState<PlaceOrderState, FormData>(placeOrder, { status: "idle" });
  const [notices, setNotices] = useState<string[]>([]);
  const [checking, startCheck] = useTransition();
  const [values, setValues] = useState({ name: "", phone: "", delivery: "recoger" as Delivery, address: "", city: "", notes: "" });

  // Al abrir la página: precios y stock al día desde el servidor.
  useEffect(() => {
    const current = readCart();
    if (current.length === 0) return;
    startCheck(async () => {
      const check = await refreshCart(current.map((i) => ({ variantId: i.variantId, qty: i.qty })));
      // Se reemplaza siempre: así el precio, la foto y el tope de stock quedan al día aunque no haya avisos.
      replaceCart(check.items);
      setNotices(check.notices);
    });
  }, []);

  // Resultado del envío: el servidor pudo ajustar el carrito o confirmar el pedido.
  useEffect(() => {
    if (state.status === "changed") replaceCart(state.check.items);
    if (state.status === "ok") clearCart();
  }, [state]);
  const shownNotices = state.status === "changed" ? state.check.notices : notices;

  if (state.status === "ok") return <Success code={state.code} total={state.total} whatsappText={state.whatsappText} />;

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-[480px] flex-col items-center gap-5 py-16 text-center">
        <ShoppingBag aria-hidden="true" className="size-12 text-muted-foreground" />
        <h1 className="font-display text-[32px] font-bold">Tu carrito está vacío</h1>
        {shownNotices.length > 0 && <Notices notices={shownNotices} />}
        <p className="text-muted-foreground">Agrega productos desde la tienda de tecnología o de ropa.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/tecnologia/tienda" className="flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground">
            Tienda tech
          </Link>
          <Link href="/moda" className="flex h-12 items-center rounded-full border-[1.5px] border-primary px-6 font-semibold">
            Ropa y Moda
          </Link>
        </div>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const subtotal = cartTotal(items);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[36px] leading-none font-extrabold tracking-[-1px] uppercase sm:text-[48px]">Tu pedido</h1>
        <p className="text-muted-foreground">Déjanos tus datos y te escribimos por WhatsApp para confirmar disponibilidad, envío y pago.</p>
      </div>

      {shownNotices.length > 0 && <Notices notices={shownNotices} />}

      <div className="flex flex-wrap-reverse items-start gap-8">
        <form action={action} noValidate className="flex min-w-0 flex-[1.3_1_420px] flex-col gap-5 rounded-[28px] border border-border bg-white p-6 sm:p-8">
          {/* Campo trampa para bots: oculto para personas y lectores de pantalla. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              No llenar
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <input type="hidden" name="cart" value={JSON.stringify(items.map((i) => ({ variantId: i.variantId, qty: i.qty })))} />

          <h2 className="font-display text-xl font-bold">Tus datos</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <label className={labelCls}>
              Nombre
              <input name="name" autoComplete="name" value={values.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} className={input} />
              <FieldError id="err-name" message={errors.name} />
            </label>
            <label className={labelCls}>
              WhatsApp
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="300 123 4567" value={values.phone} onChange={set("phone")} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "err-phone" : undefined} className={input} />
              <FieldError id="err-phone" message={errors.phone} />
            </label>
          </div>

          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 font-display text-xl font-bold">Entrega</legend>
            {deliveries.map((d) => (
              <label
                key={d}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl border p-4",
                  values.delivery === d ? "border-primary bg-[#F4F7FB]" : "border-input",
                )}
              >
                <input
                  type="radio"
                  name="delivery"
                  value={d}
                  checked={values.delivery === d}
                  onChange={() => setValues((v) => ({ ...v, delivery: d }))}
                  className="mt-0.5 size-5 accent-[#0A1F5C]"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold">{deliveryLabels[d]}</span>
                  <span className="text-sm text-muted-foreground">
                    {d === "recoger" ? `${site.address}, ${site.city}. ${deliveryHints[d]}` : deliveryHints[d]}
                  </span>
                </span>
              </label>
            ))}
            <FieldError id="err-delivery" message={errors.delivery} />
          </fieldset>

          {values.delivery !== "recoger" && (
            <label className={labelCls}>
              {values.delivery === "domicilio" ? "Dirección en Neiva y barrio" : "Dirección"}
              <input name="address" autoComplete="street-address" value={values.address} onChange={set("address")} aria-invalid={!!errors.address} aria-describedby={errors.address ? "err-address" : undefined} className={input} />
              <FieldError id="err-address" message={errors.address} />
            </label>
          )}
          {values.delivery === "nacional" && (
            <label className={labelCls}>
              Ciudad y departamento
              <input name="city" autoComplete="address-level2" placeholder="Ej.: Pitalito, Huila" value={values.city} onChange={set("city")} aria-invalid={!!errors.city} aria-describedby={errors.city ? "err-city" : undefined} className={input} />
              <FieldError id="err-city" message={errors.city} />
            </label>
          )}

          <label className={labelCls}>
            Notas <span className="font-normal text-muted-foreground">(opcional)</span>
            <textarea name="notes" rows={3} maxLength={500} placeholder="Ej.: es un regalo, llamar antes de llegar…" value={values.notes} onChange={set("notes")} className={cn(input, "h-auto resize-y py-3")} />
            <FieldError id="err-notes" message={errors.notes} />
          </label>

          {state.status === "error" && state.message && (
            <p role="alert" className="rounded-2xl bg-[#FFF1EE] px-4 py-3 text-sm font-medium text-[#A3261A]">
              {state.message}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || checking}
            className="flex h-[54px] cursor-pointer items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Enviando pedido…" : `Hacer pedido · ${formatPrice(subtotal)}`}
          </button>
          <p className="text-center text-[13px] text-muted-foreground">Todavía no pagas nada: confirmamos todo contigo por WhatsApp.</p>
        </form>

        <aside aria-labelledby="resumen-t" className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 rounded-[28px] border border-border bg-white p-6">
          <h2 id="resumen-t" className="font-display text-xl font-bold">
            Resumen {checking && <span className="text-sm font-normal text-muted-foreground">· actualizando…</span>}
          </h2>
          <ul className="flex flex-col gap-4">
            {items.map((i) => (
              <li key={i.variantId} className="flex gap-3">
                <Link href={productHref(i.store, i.productSlug)} className="photo-slot relative size-16 shrink-0 overflow-hidden rounded-xl">
                  {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{i.name}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {i.variantLabel ? `${i.variantLabel} · ` : ""}
                    {i.qty} × {formatPrice(i.price)}
                  </span>
                </div>
                <span className="font-semibold whitespace-nowrap">{formatPrice(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-2 border-t border-border pt-4 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Envío</dt>
              <dd>{values.delivery === "recoger" ? "Sin costo" : "Por confirmar"}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Notices({ notices }: { notices: string[] }) {
  return (
    <div role="status" className="rounded-2xl bg-[#FFF6E0] px-5 py-4 text-[15px] text-[#7A4B00]">
      <p className="font-semibold">Actualizamos tu carrito:</p>
      <ul className="mt-1 list-disc pl-5">
        {notices.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} className="text-[13px] font-medium text-[#A3261A]">
      {message}
    </span>
  );
}

function Success({ code, total, whatsappText }: { code: string; total: string; whatsappText: string }) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center gap-5 py-10 text-center">
      <CheckCircle2 aria-hidden="true" className="size-14 text-[#1E9B5A]" />
      <h1 className="font-display text-[34px] leading-tight font-extrabold">¡Pedido {code} recibido!</h1>
      <p className="text-[17px] text-muted-foreground">
        Subtotal {total}. Último paso: envíanos el pedido por WhatsApp para confirmarte disponibilidad, valor del envío y forma de pago.
      </p>
      <a
        href={whatsappLink(whatsappText)}
        className="flex h-[56px] items-center gap-2.5 rounded-full bg-[#1E9B5A] px-8 text-base font-semibold text-white"
      >
        <MessageCircle aria-hidden="true" className="size-5" />
        Enviar pedido por WhatsApp
      </a>
      <p className="text-sm text-muted-foreground">
        Guarda tu código <strong className="text-foreground">{code}</strong>. Si no nos escribes, también te contactaremos al número que dejaste.
      </p>
      <Link href="/" className="text-[15px] font-semibold underline underline-offset-4">
        Volver al inicio
      </Link>
    </div>
  );
}
