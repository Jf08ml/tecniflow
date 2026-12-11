"use client";

import { useActionState } from "react";
import { saveBusinessSettings, saveModaSettings, type SettingsState } from "@/actions/admin/settings";
import { btn, Card, field, PageHeader } from "@/components/admin/ui";

type Settings = { hours: string; season: string; dropName: string };

export function SettingsBoard({
  settings,
  canEditBusiness,
  defaultHours,
}: {
  settings: Settings;
  canEditBusiness: boolean;
  defaultHours: string;
}) {
  return (
    <>
      <PageHeader title="Ajustes de la tienda" description="Textos de la web que puedes cambiar sin publicar una versión nueva." />

      <SettingsForm
        title="Portada de Moda"
        description="Aparecen en la parte de arriba de la página de Moda. Déjalos vacíos para ocultarlos."
        action={saveModaSettings}
      >
        <label className={field.label}>
          Temporada
          <input name="season" maxLength={40} placeholder="Ej.: Diciembre 2026" defaultValue={settings.season} className={field.input} />
          <span className={hint}>Se ve como “NUEVA COLECCIÓN · DICIEMBRE 2026”.</span>
        </label>
        <label className={field.label}>
          Nombre del drop
          <input name="dropName" maxLength={30} placeholder="Ej.: Neón" defaultValue={settings.dropName} className={field.input} />
          <span className={hint}>Se ve en la tarjeta azul como “Drop Neón”. Vacío, la tarjeta dice “Lo nuevo”.</span>
        </label>
      </SettingsForm>

      {canEditBusiness && (
        <SettingsForm
          title="Datos del negocio"
          description="Se muestran en la sección de contacto de Tecnología y en la página para agendar."
          action={saveBusinessSettings}
        >
          <label className={field.label}>
            Horario de atención
            <input name="hours" maxLength={80} placeholder={defaultHours} defaultValue={settings.hours} className={field.input} />
            <span className={hint}>Ej.: Lunes a sábado, 8:00 a. m. a 7:00 p. m. Vacío, se muestra “{defaultHours}”.</span>
          </label>
        </SettingsForm>
      )}
    </>
  );
}

const hint = "text-[13px] font-normal text-muted-foreground";

function SettingsForm({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action: (prev: SettingsState, formData: FormData) => Promise<SettingsState>;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const id = `ajustes-${title.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <section aria-labelledby={id}>
      <Card className="max-w-[640px]">
        <form action={formAction} className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h2 id={id} className="font-display text-[19px] font-semibold">
              {title}
            </h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="submit" disabled={pending} className={btn.primary}>
              {pending ? "Guardando…" : "Guardar"}
            </button>
            <p aria-live="polite" className="text-sm">
              {!pending && state.status === "ok" && <span className="font-medium text-ok">Guardado. Ya se ve en la web.</span>}
            </p>
          </div>
          {state.status === "error" && (
            <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
              {state.error}
            </p>
          )}
        </form>
      </Card>
    </section>
  );
}
