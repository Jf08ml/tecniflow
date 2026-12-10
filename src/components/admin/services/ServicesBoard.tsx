"use client";

import { startTransition, useActionState, useEffect, useOptimistic, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { deleteService, saveService, setServiceVisible, type SaveServiceState } from "@/actions/admin/services";
import { btn, Card, field, PageHeader, Switch } from "@/components/admin/ui";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatPrice, serviceIcons, type ServiceIcon } from "@/data/catalog";
import type { ServiceRow } from "@/db/admin-queries";
import { cn } from "@/lib/utils";

const iconLabels: Record<ServiceIcon, string> = {
  laptop: "Portátil / PC",
  gamepad: "Consola / control",
  cog: "Mantenimiento",
  code: "Software",
};

export function ServicesBoard({ services }: { services: ServiceRow[] }) {
  const [editing, setEditing] = useState<ServiceRow | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useOptimistic(services, (state, { id, visible }: { id: string; visible: boolean }) =>
    state.map((s) => (s.id === id ? { ...s, visible } : s)),
  );

  function toggle(id: string, visible: boolean) {
    setError(null);
    startTransition(async () => {
      setOptimistic({ id, visible });
      const result = await setServiceVisible(id, visible);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <>
      <PageHeader title="Servicios" description="Edita los servicios que ves en la web.">
        <button type="button" onClick={() => setEditing("new")} className={btn.primary}>
          <Plus aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
          Nuevo servicio
        </button>
      </PageHeader>

      {error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      <section aria-labelledby="cat-h" className="flex flex-col gap-3.5">
        <h2 id="cat-h" className="font-display text-[19px] font-semibold">
          Catálogo de servicios
        </h2>
        {optimistic.length === 0 && (
          <Card className="p-8 text-center text-muted-foreground">Todavía no hay servicios. Crea el primero.</Card>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3.5">
          {optimistic.map((s) => (
            <article key={s.id} className="flex flex-col gap-3 rounded-[18px] border border-border bg-white p-[18px]">
              <div className="flex items-start justify-between gap-2.5">
                <h3 className="text-base font-semibold">{s.name}</h3>
                <Switch checked={s.visible} onChange={(v) => toggle(s.id, v)} label={`Mostrar ${s.name} en la web`} />
              </div>
              <p className="text-[13px] leading-normal text-muted-foreground">{s.description}</p>
              <dl className="grid grid-cols-2 gap-2 text-[13px]">
                <div className="flex flex-col gap-0.5 rounded-[10px] bg-[#F6F8FC] px-2.5 py-2">
                  <dt className="text-muted-foreground">Desde</dt>
                  <dd className="font-semibold">{formatPrice(s.priceFrom)}</dd>
                </div>
                <div className="flex flex-col gap-0.5 rounded-[10px] bg-[#F6F8FC] px-2.5 py-2">
                  <dt className="text-muted-foreground">Tiempo</dt>
                  <dd className="font-semibold">{s.estimatedDays ?? "[X días]"}</dd>
                </div>
              </dl>
              <div className="flex items-center justify-between">
                <span className={cn("text-xs font-semibold", s.visible ? "text-ok" : "text-muted-foreground")}>
                  {s.visible ? "Visible en la web" : "Oculto"}
                </span>
                <button type="button" onClick={() => setEditing(services.find((x) => x.id === s.id) ?? null)} className={btn.soft}>
                  Editar
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent
          side="right"
          data-theme="admin"
          showCloseButton={false}
          className="w-full gap-0 overflow-y-auto bg-white p-0 text-foreground sm:max-w-[440px]"
        >
          {editing !== null && (
            <ServiceForm
              key={editing === "new" ? "new" : editing.id}
              service={editing === "new" ? null : editing}
              onClose={() => setEditing(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function ServiceForm({ service, onClose }: { service: ServiceRow | null; onClose: () => void }) {
  const [state, action, pending] = useActionState<SaveServiceState, FormData>(saveService, { status: "idle" });
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (state.status === "ok") onClose();
  }, [state, onClose]);

  async function remove() {
    if (!service || !confirm(`¿Eliminar el servicio “${service.name}”?`)) return;
    const result = await deleteService(service.id);
    if (result.ok) onClose();
    else setDeleteError(result.error);
  }

  return (
    <form action={action} className="flex min-h-full flex-col gap-4 p-6 sm:p-7">
      <input type="hidden" name="id" value={service?.id ?? ""} />
      <div className="flex items-center justify-between gap-3">
        <SheetTitle className="font-display text-[22px] font-bold">{service ? "Editar servicio" : "Nuevo servicio"}</SheetTitle>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="grid size-11 cursor-pointer place-items-center rounded-xl border border-input bg-white"
        >
          <X aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
      <SheetDescription className="text-sm text-muted-foreground">Así aparece en la sección “Servicio técnico” de la web.</SheetDescription>

      <label className={field.label}>
        Nombre
        <input name="name" required defaultValue={service?.name} className={field.input} />
      </label>
      <label className={field.label}>
        Descripción corta
        <textarea name="description" rows={2} maxLength={300} defaultValue={service?.description} className={field.textarea} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={field.label}>
          Precio desde
          <input name="priceFrom" inputMode="numeric" placeholder="[PRECIO]" defaultValue={service?.priceFrom ?? ""} className={field.input} />
        </label>
        <label className={field.label}>
          Tiempo estimado
          <input name="estimatedDays" placeholder="1 a 2 días" defaultValue={service?.estimatedDays ?? ""} className={field.input} />
        </label>
      </div>
      <label className={field.label}>
        Ícono
        <select name="icon" defaultValue={service?.icon ?? "laptop"} className={field.select}>
          {serviceIcons.map((i) => (
            <option key={i} value={i}>
              {iconLabels[i]}
            </option>
          ))}
        </select>
      </label>
      <label className={field.check}>
        <input name="visible" type="checkbox" defaultChecked={service?.visible ?? true} className={field.checkbox} />
        Visible en la web
      </label>

      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {state.error}
        </p>
      )}
      {deleteError && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {deleteError}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pt-2">
        <div className="flex gap-2.5">
          <button type="button" onClick={onClose} className={cn(btn.outline, "h-[50px] flex-1")}>
            Cancelar
          </button>
          <button type="submit" disabled={pending} className={cn(btn.primary, "h-[50px] flex-[2]")}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
        {service && (
          <button type="button" onClick={remove} className={btn.danger}>
            <Trash2 aria-hidden="true" className="size-4" />
            Eliminar servicio
          </button>
        )}
      </div>
    </form>
  );
}
