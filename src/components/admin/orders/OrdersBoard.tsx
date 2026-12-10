"use client";

import { startTransition, useOptimistic, useState } from "react";
import { ChevronRight, MessageCircle, Trash2, X } from "lucide-react";
import { deleteOrder, saveOrderNotes, setOrderStatus } from "@/actions/admin/orders";
import { btn, Card, field, PageHeader } from "@/components/admin/ui";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { RepairOrderRow } from "@/db/repair-queries";
import { deviceLabels, nextStatus, orderStatuses, statusLabels, type OrderStatus } from "@/lib/repairs";
import { customerWhatsappLink, site } from "@/lib/site";
import { cn } from "@/lib/utils";

// Zona horaria fija: el servidor y el navegador muestran la misma hora (sin error de hidratación).
const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: site.timeZone });

const badge: Record<OrderStatus, string> = {
  recibido: "bg-[#E3EDFF] text-[#1546B8]",
  diagnostico: "bg-warn-bg text-warn",
  reparacion: "bg-[#E6F7FB] text-[#0B6A80]",
  listo: "bg-ok-bg text-ok",
  entregado: "bg-[#EEF2F8] text-muted-foreground",
};

/** Texto del botón que avanza la orden al siguiente estado. */
const advanceLabel: Record<OrderStatus, string> = {
  recibido: "Empezar diagnóstico",
  diagnostico: "Pasar a reparación",
  reparacion: "Marcar como listo",
  listo: "Marcar entregado",
  entregado: "",
};

type Filter = "activas" | OrderStatus;

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", badge[status])}>{statusLabels[status]}</span>;
}

export function OrdersBoard({ orders }: { orders: RepairOrderRow[] }) {
  const [filter, setFilter] = useState<Filter>("activas");
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useOptimistic(orders, (state, { id, status }: { id: string; status: OrderStatus }) =>
    state.map((o) => (o.id === id ? { ...o, status } : o)),
  );

  function changeStatus(id: string, status: OrderStatus) {
    setError(null);
    startTransition(async () => {
      setOptimistic({ id, status });
      const result = await setOrderStatus(id, status);
      if (!result.ok) setError(result.error);
    });
  }

  const counts = Object.fromEntries(orderStatuses.map((s) => [s, optimistic.filter((o) => o.status === s).length])) as Record<
    OrderStatus,
    number
  >;
  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "activas", label: "Activas", n: optimistic.length - counts.entregado },
    ...orderStatuses.map((s) => ({ key: s, label: statusLabels[s], n: counts[s] })),
  ];
  const visible = optimistic.filter((o) => (filter === "activas" ? o.status !== "entregado" : o.status === filter));
  const open = optimistic.find((o) => o.id === openId) ?? null;

  return (
    <>
      <PageHeader title="Órdenes de reparación" description="Solicitudes de la web. Cada cambio de estado lo ve el cliente con su código." />

      {error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      <div role="tablist" aria-label="Filtrar órdenes" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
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
          {orders.length === 0 ? "Todavía no llegan solicitudes desde la web." : "No hay órdenes en este estado."}
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((o) => {
            const next = nextStatus(o.status);
            return (
              <li key={o.id}>
                <article className="flex flex-col gap-3 rounded-[18px] border border-border bg-white p-[18px] sm:flex-row sm:items-center sm:gap-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold text-[#1546B8]">{o.code}</span>
                      <StatusBadge status={o.status} />
                      <span className="text-xs text-muted-foreground">{dateFmt.format(o.createdAt)}</span>
                    </div>
                    <h3 className="text-base font-semibold">
                      {o.customerName} · <span className="font-normal text-muted-foreground">{deviceLabels[o.deviceType] ?? o.deviceType}</span>
                    </h3>
                    <p className="line-clamp-2 text-[13px] leading-normal text-muted-foreground">{o.issue}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={customerWhatsappLink(o.customerPhone, `Hola ${o.customerName}, te escribimos de ${site.name} por tu orden ${o.code}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Escribir a ${o.customerName} por WhatsApp`}
                      title={o.customerPhone}
                      className={cn(btn.outline, "w-11 px-0")}
                    >
                      <MessageCircle aria-hidden="true" className="size-[18px]" />
                    </a>
                    {next && (
                      <button type="button" onClick={() => changeStatus(o.id, next)} className={btn.primary}>
                        {advanceLabel[o.status]}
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
          className="w-full gap-0 overflow-y-auto bg-white p-0 text-foreground sm:max-w-[480px]"
        >
          {open && <OrderDetail key={open.id} order={open} onStatus={changeStatus} onClose={() => setOpenId(null)} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function OrderDetail({
  order,
  onStatus,
  onClose,
}: {
  order: RepairOrderRow;
  onStatus: (id: string, status: OrderStatus) => void;
  onClose: () => void;
}) {
  const [notes, setNotes] = useState(order.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setSaving(true);
    setMessage(null);
    const result = await saveOrderNotes(order.id, notes);
    setSaving(false);
    setMessage(result.ok ? { ok: true, text: "Notas guardadas." } : { ok: false, text: result.error });
  }

  async function remove() {
    if (!confirm(`¿Eliminar la orden ${order.code}? El cliente ya no podrá consultarla.`)) return;
    const result = await deleteOrder(order.id);
    if (result.ok) onClose();
    else setMessage({ ok: false, text: result.error });
  }

  return (
    <div className="flex min-h-full flex-col gap-5 p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <SheetTitle className="font-mono text-[22px] font-bold">{order.code}</SheetTitle>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="grid size-11 cursor-pointer place-items-center rounded-xl border border-input bg-white"
        >
          <X aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
      <SheetDescription className="-mt-3 text-sm text-muted-foreground">Solicitada el {dateFmt.format(order.createdAt)}</SheetDescription>

      <dl className="grid grid-cols-2 gap-2.5 text-sm">
        <div className="flex flex-col gap-0.5 rounded-[10px] bg-[#F6F8FC] px-3 py-2.5">
          <dt className="text-muted-foreground">Cliente</dt>
          <dd className="font-semibold">{order.customerName}</dd>
        </div>
        <div className="flex flex-col gap-0.5 rounded-[10px] bg-[#F6F8FC] px-3 py-2.5">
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
        <div className="col-span-2 flex flex-col gap-0.5 rounded-[10px] bg-[#F6F8FC] px-3 py-2.5">
          <dt className="text-muted-foreground">{deviceLabels[order.deviceType] ?? order.deviceType} · falla</dt>
          <dd className="leading-normal whitespace-pre-line">{order.issue}</dd>
        </div>
      </dl>

      <label className={field.label}>
        Estado
        <select value={order.status} onChange={(e) => onStatus(order.id, e.target.value as OrderStatus)} className={field.select}>
          {orderStatuses.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-2">
        <label className={field.label}>
          Notas internas
          <textarea
            rows={4}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Diagnóstico, repuestos, precio acordado… (el cliente no las ve)"
            className={field.textarea}
          />
        </label>
        <button type="button" onClick={save} disabled={saving || notes === (order.notes ?? "")} className={cn(btn.dark, "self-start")}>
          {saving ? "Guardando…" : "Guardar notas"}
        </button>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={cn("text-sm font-medium", message.ok ? "text-ok" : "text-warn")}>
            {message.text}
          </p>
        )}
      </div>

      <section aria-labelledby="ev-h" className="flex flex-col gap-2.5">
        <h3 id="ev-h" className="font-display text-base font-semibold">
          Historial
        </h3>
        <ol className="flex flex-col gap-2 text-sm">
          {[...order.events].reverse().map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <StatusBadge status={e.toStatus} />
              <span className="text-muted-foreground">
                {dateFmt.format(e.createdAt)} · {e.by?.name ?? "Web"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <button type="button" onClick={remove} className={cn(btn.danger, "mt-auto")}>
        <Trash2 aria-hidden="true" className="size-4" />
        Eliminar orden
      </button>
    </div>
  );
}
