"use client";

import { startTransition, useOptimistic, useState } from "react";
import { ChevronRight, MessageCircle, Trash2, X } from "lucide-react";
import { deleteSaleOrder, setSaleStatus, setShippingCost } from "@/actions/admin/sales";
import { btn, Card, field, PageHeader } from "@/components/admin/ui";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatPrice } from "@/data/catalog";
import type { SaleOrderRow } from "@/db/sale-queries";
import { deliveryLabels, saleStatuses, saleStatusLabel, type SaleStatus } from "@/lib/orders";
import { customerWhatsappLink, site } from "@/lib/site";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: site.timeZone });

const badge: Record<SaleStatus, string> = {
  nuevo: "bg-[#E3EDFF] text-[#1546B8]",
  confirmado: "bg-warn-bg text-warn",
  despachado: "bg-[#E6F7FB] text-[#0B6A80]",
  entregado: "bg-ok-bg text-ok",
  cancelado: "bg-[#EEF2F8] text-muted-foreground line-through",
};

/** Siguiente paso habitual y el texto de su botón. */
function nextStep(o: SaleOrderRow): { status: SaleStatus; label: string } | null {
  switch (o.status) {
    case "nuevo":
      return { status: "confirmado", label: "Confirmar pago" };
    case "confirmado":
      return { status: "despachado", label: o.delivery === "recoger" ? "Listo para recoger" : "Marcar enviado" };
    case "despachado":
      return { status: "entregado", label: "Marcar entregado" };
    default:
      return null;
  }
}

const isActive = (s: SaleStatus) => s === "nuevo" || s === "confirmado" || s === "despachado";

type Filter = "activos" | SaleStatus;

const filterLabel: Record<SaleStatus, string> = {
  nuevo: "Nuevos",
  confirmado: "Confirmados",
  despachado: "Enviados o listos",
  entregado: "Entregados",
  cancelado: "Cancelados",
};

function StatusBadge({ order }: { order: Pick<SaleOrderRow, "status" | "delivery"> }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", badge[order.status])}>
      {saleStatusLabel(order.status, order.delivery)}
    </span>
  );
}

export function SalesBoard({ orders }: { orders: SaleOrderRow[] }) {
  const [filter, setFilter] = useState<Filter>("activos");
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useOptimistic(orders, (state, { id, status }: { id: string; status: SaleStatus }) =>
    state.map((o) => (o.id === id ? { ...o, status } : o)),
  );

  function changeStatus(id: string, status: SaleStatus) {
    setError(null);
    startTransition(async () => {
      setOptimistic({ id, status });
      const result = await setSaleStatus(id, status);
      if (!result.ok) setError(result.error);
    });
  }

  const count = (s: SaleStatus) => optimistic.filter((o) => o.status === s).length;
  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "activos", label: "Activos", n: optimistic.filter((o) => isActive(o.status)).length },
    ...saleStatuses.map((s) => ({ key: s, label: filterLabel[s], n: count(s) })),
  ];
  const visible = optimistic.filter((o) => (filter === "activos" ? isActive(o.status) : o.status === filter));
  const open = optimistic.find((o) => o.id === openId) ?? null;

  return (
    <>
      <PageHeader
        title="Pedidos de la tienda"
        description="Pedidos del carrito. Confirma por WhatsApp y marca “Confirmar pago”: ahí se descuenta el stock."
      />

      {error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      <div role="tablist" aria-label="Filtrar pedidos" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={filter === t.key}
            onClick={() => setFilter(t.key)}
            className={cn(
              "flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap",
              filter === t.key ? "bg-[#0A1F5C] text-white" : "bg-white text-foreground hover:bg-[#EEF2F8]",
            )}
          >
            {t.label}
            <span className={cn("font-mono text-xs", filter === t.key ? "text-[#35E0FF]" : "text-muted-foreground")}>{t.n}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          {orders.length === 0 ? "Todavía no llegan pedidos desde la web." : "No hay pedidos en este estado."}
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((o) => {
            const next = nextStep(o);
            const units = o.items.reduce((n, i) => n + i.qty, 0);
            return (
              <li key={o.id}>
                <article className="flex flex-col gap-3 rounded-[18px] border border-border bg-white p-[18px] sm:flex-row sm:items-center sm:gap-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold text-[#1546B8]">{o.code}</span>
                      <StatusBadge order={o} />
                      <span className="text-xs text-muted-foreground">{dateFmt.format(o.createdAt)}</span>
                    </div>
                    <h3 className="text-base font-semibold">
                      {o.customerName} · <span className="font-normal text-muted-foreground">{deliveryLabels[o.delivery]}</span>
                    </h3>
                    <p className="text-[13px] text-muted-foreground">
                      {units} {units === 1 ? "unidad" : "unidades"} · {formatPrice(o.subtotal)}
                      {o.shippingCost !== null && ` + envío ${formatPrice(o.shippingCost)}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={customerWhatsappLink(o.customerPhone, `Hola ${o.customerName}, te escribimos de ${site.name} por tu pedido ${o.code}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Escribir a ${o.customerName} por WhatsApp`}
                      title={o.customerPhone}
                      className={cn(btn.outline, "w-11 px-0")}
                    >
                      <MessageCircle aria-hidden="true" className="size-[18px]" />
                    </a>
                    {next && (
                      <button type="button" onClick={() => changeStatus(o.id, next.status)} className={btn.primary}>
                        {next.label}
                      </button>
                    )}
                    <button type="button" onClick={() => setOpenId(o.id)} className={btn.outline}>
                      Detalle
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent
          side="right"
          data-theme="admin"
          showCloseButton={false}
          className="w-full gap-0 overflow-y-auto bg-white p-0 text-foreground sm:max-w-[520px]"
        >
          {open && <SaleDetail key={open.id} order={open} onStatus={changeStatus} onClose={() => setOpenId(null)} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function SaleDetail({
  order,
  onStatus,
  onClose,
}: {
  order: SaleOrderRow;
  onStatus: (id: string, status: SaleStatus) => void;
  onClose: () => void;
}) {
  const [shipping, setShipping] = useState(order.shippingCost === null ? "" : String(order.shippingCost));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const shippingNumber = shipping.replace(/[^\d]/g, "") === "" ? null : Number(shipping.replace(/[^\d]/g, ""));
  const total = order.subtotal + (order.shippingCost ?? 0);

  async function saveShipping() {
    setSaving(true);
    setMessage(null);
    const result = await setShippingCost(order.id, shipping);
    setSaving(false);
    setMessage(result.ok ? { ok: true, text: "Envío guardado." } : { ok: false, text: result.error });
  }

  async function remove() {
    if (!confirm(`¿Eliminar el pedido ${order.code}? Úsalo solo para pruebas o pedidos falsos.`)) return;
    const result = await deleteSaleOrder(order.id);
    if (result.ok) onClose();
    else setMessage({ ok: false, text: result.error });
  }

  const info = "flex flex-col gap-0.5 rounded-[10px] bg-[#F6F8FC] px-3 py-2.5";

  return (
    <div className="flex min-h-full flex-col gap-5 p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <SheetTitle className="font-mono text-[22px] font-bold">{order.code}</SheetTitle>
        <button type="button" aria-label="Cerrar" onClick={onClose} className="grid size-11 cursor-pointer place-items-center rounded-xl border border-input bg-white">
          <X aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
      <SheetDescription className="-mt-3 text-sm text-muted-foreground">Pedido el {dateFmt.format(order.createdAt)}</SheetDescription>

      <dl className="grid grid-cols-2 gap-2.5 text-sm">
        <div className={info}>
          <dt className="text-muted-foreground">Cliente</dt>
          <dd className="font-semibold">{order.customerName}</dd>
        </div>
        <div className={info}>
          <dt className="text-muted-foreground">WhatsApp</dt>
          <dd>
            <a
              href={customerWhatsappLink(order.customerPhone)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#1546B8] underline-offset-4 hover:underline"
            >
              {order.customerPhone}
            </a>
          </dd>
        </div>
        <div className={cn(info, "col-span-2")}>
          <dt className="text-muted-foreground">{deliveryLabels[order.delivery]}</dt>
          <dd className="leading-normal">
            {order.delivery === "recoger" ? "En el local" : [order.address, order.city].filter(Boolean).join(", ")}
          </dd>
        </div>
        {order.notes && (
          <div className={cn(info, "col-span-2")}>
            <dt className="text-muted-foreground">Notas del cliente</dt>
            <dd className="leading-normal whitespace-pre-line">{order.notes}</dd>
          </div>
        )}
      </dl>

      <section aria-labelledby="items-h" className="flex flex-col gap-2.5">
        <h3 id="items-h" className="font-display text-base font-semibold">
          Productos
        </h3>
        <ul className="flex flex-col divide-y divide-border rounded-[14px] border border-border text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-3 px-3.5 py-3">
              <span className="flex flex-col">
                <span className="font-semibold">
                  {i.qty} × {i.productName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {[i.variantLabel, i.sku, i.store === "tech" ? "Tecnología" : "Moda"].filter(Boolean).join(" · ")}
                  {!i.variantId && " · ya no está en el inventario"}
                </span>
              </span>
              <span className="font-semibold whitespace-nowrap">{formatPrice(i.unitPrice * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1.5 px-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Envío</dt>
            <dd>{order.delivery === "recoger" ? "Sin costo" : order.shippingCost === null ? "Por confirmar" : formatPrice(order.shippingCost)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatPrice(total)}</dd>
          </div>
        </dl>
      </section>

      {order.delivery !== "recoger" && (
        <div className="flex flex-col gap-2">
          <label className={field.label}>
            Valor del envío acordado
            <input
              inputMode="numeric"
              placeholder="Por confirmar"
              value={shipping}
              onChange={(e) => setShipping(e.target.value)}
              className={field.input}
            />
          </label>
          <button type="button" onClick={saveShipping} disabled={saving || shippingNumber === order.shippingCost} className={cn(btn.dark, "self-start")}>
            {saving ? "Guardando…" : "Guardar envío"}
          </button>
        </div>
      )}

      <label className={field.label}>
        Estado
        <select value={order.status} onChange={(e) => onStatus(order.id, e.target.value as SaleStatus)} className={field.select}>
          {saleStatuses.map((s) => (
            <option key={s} value={s}>
              {saleStatusLabel(s, order.delivery)}
            </option>
          ))}
        </select>
        <span className="text-[13px] font-normal text-muted-foreground">
          {order.stockApplied
            ? "El stock de este pedido ya se descontó. Si lo cancelas, vuelve al inventario."
            : "El stock se descuenta al confirmar el pago."}
        </span>
      </label>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={cn("text-sm font-medium", message.ok ? "text-ok" : "text-warn")}>
          {message.text}
        </p>
      )}

      {!order.stockApplied && (
        <button type="button" onClick={remove} className={cn(btn.danger, "mt-auto")}>
          <Trash2 aria-hidden="true" className="size-4" />
          Eliminar pedido
        </button>
      )}
    </div>
  );
}
