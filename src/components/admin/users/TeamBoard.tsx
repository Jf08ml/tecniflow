"use client";

import { startTransition, useActionState, useOptimistic, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { inviteUser, removeUser, setArea, setRole, type InviteState } from "@/actions/admin/users";
import { btn, Card, field, PageHeader } from "@/components/admin/ui";
import type { Area, Role } from "@/db/schema";
import { allAreas, areaLabels } from "@/lib/auth/permissions";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type Member = { id: string; name: string; email: string; role: Role; areas: Area[] };
type LogEntry = { id: string; who: string; summary: string; at: string };

type Change = { kind: "role"; id: string; role: Role } | { kind: "area"; id: string; area: Area; on: boolean } | { kind: "remove"; id: string };

const perms: [string, "scoped" | "no"][] = [
  ["Ver inventario", "scoped"],
  ["Cambiar stock y precios", "scoped"],
  ["Crear y eliminar productos", "scoped"],
  ["Editar servicios y mostrarlos u ocultarlos", "scoped"],
  ["Gestionar órdenes de reparación", "scoped"],
  ["Invitar usuarios y cambiar roles", "no"],
  ["Ver el historial de cambios de todos", "no"],
];

// Zona horaria fija: el servidor y el navegador muestran la misma hora (sin error de hidratación).
const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: site.timeZone });

export function TeamBoard({ meId, team, log }: { meId: string; team: Member[]; log: LogEntry[] }) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [members, apply] = useOptimistic(team, (state, c: Change) => {
    if (c.kind === "remove") return state.filter((m) => m.id !== c.id);
    return state.map((m) => {
      if (m.id !== c.id) return m;
      if (c.kind === "role") return { ...m, role: c.role };
      return { ...m, areas: c.on ? [...m.areas, c.area] : m.areas.filter((a) => a !== c.area) };
    });
  });

  function run(change: Change, call: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      apply(change);
      const result = await call();
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <>
      <PageHeader
        title="Usuarios y roles"
        description="Solo el Superadmin ve esta sección. Decide quién administra cada tienda y los servicios."
      >
        <button type="button" aria-expanded={inviteOpen} onClick={() => setInviteOpen(!inviteOpen)} className={btn.primary}>
          <Plus aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
          Invitar usuario
        </button>
      </PageHeader>

      {inviteOpen && <InviteForm onDone={() => setInviteOpen(false)} />}

      {error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      {/* Equipo */}
      <Card className="overflow-hidden">
        <h2 className="border-b border-[#E5EBF4] px-5 py-[18px] font-display text-lg font-semibold">Equipo</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead className="bg-[#F6F8FC] text-left text-xs font-semibold tracking-[0.5px] text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-5 py-3">Usuario</th>
                <th scope="col" className="px-3 py-3">Rol</th>
                <th scope="col" className="px-3 py-3">Puede administrar</th>
                <th scope="col" className="px-5 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const isMe = m.id === meId;
                const isSuper = m.role === "superadmin";
                return (
                  <tr key={m.id} className="border-t border-[#EEF2F8]">
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-3">
                        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-tint font-bold">
                          {m.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="flex flex-col">
                          <span className="font-semibold">
                            {m.name}
                            {isMe && <span className="ml-1.5 text-xs font-medium text-muted-foreground">(tú)</span>}
                          </span>
                          <span className="text-xs text-muted-foreground">{m.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      {isMe ? (
                        <span className="rounded-full bg-[#0A1F5C] px-2.5 py-1.5 text-xs font-bold text-white">Superadmin</span>
                      ) : (
                        <label>
                          <span className="sr-only">Rol de {m.name}</span>
                          <select
                            value={m.role}
                            onChange={(e) => {
                              const role = e.target.value as Role;
                              run({ kind: "role", id: m.id, role }, () => setRole(m.id, role));
                            }}
                            className="h-9 rounded-[10px] border border-input bg-white px-2 text-[13px] font-semibold"
                          >
                            <option value="admin">Admin</option>
                            <option value="superadmin">Superadmin</option>
                          </select>
                        </label>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      {isSuper ? (
                        <span className="text-[13px] text-muted-foreground">Todas las áreas</span>
                      ) : (
                        <span className="flex flex-wrap gap-1.5">
                          {allAreas.map((area) => {
                            const on = m.areas.includes(area);
                            return (
                              <button
                                key={area}
                                type="button"
                                aria-pressed={on}
                                aria-label={`${areaLabels[area]} para ${m.name}`}
                                onClick={() => run({ kind: "area", id: m.id, area, on: !on }, () => setArea(m.id, area, !on))}
                                className={cn(
                                  "flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-3 text-[13px] font-semibold",
                                  on ? "border-primary bg-ok-bg text-ok" : "border-dashed border-[#8A97B0] bg-white text-muted-foreground",
                                )}
                              >
                                {on && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
                                {areaLabels[area]}
                              </button>
                            );
                          })}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="flex justify-end">
                        {!isMe && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`¿Quitar el acceso al panel a ${m.name}? Se borra su cuenta.`)) {
                                run({ kind: "remove", id: m.id }, () => removeUser(m.id));
                              }
                            }}
                            className={cn(btn.soft, "text-[#A3261A]")}
                          >
                            Quitar acceso
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Matriz de permisos */}
      <Card className="overflow-hidden">
        <h2 className="border-b border-[#E5EBF4] px-5 py-[18px] font-display text-lg font-semibold">Qué puede hacer cada rol</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-sm">
            <thead className="bg-[#F6F8FC] text-xs font-semibold tracking-[0.5px] text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-5 py-3 text-left">Permiso</th>
                <th scope="col" className="px-3 py-3 text-center">Superadmin</th>
                <th scope="col" className="px-3 py-3 text-center">Admin</th>
              </tr>
            </thead>
            <tbody>
              {perms.map(([label, admin]) => (
                <tr key={label} className="border-t border-[#EEF2F8]">
                  <th scope="row" className="px-5 py-3 text-left font-normal">
                    {label}
                  </th>
                  <td className="px-3 py-3">
                    <Check role="img" aria-label="Sí" className="mx-auto size-[22px] text-primary" strokeWidth={2.6} />
                  </td>
                  <td className="px-3 py-3 text-center text-[13px] text-muted-foreground">
                    {admin === "scoped" ? (
                      "Solo en sus áreas"
                    ) : (
                      <X role="img" aria-label="No" className="mx-auto size-5 text-[#8A97B0]" strokeWidth={2.4} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Historial */}
      <section aria-labelledby="act-h" className="flex flex-col gap-3">
        <h2 id="act-h" className="font-display text-lg font-semibold">
          Historial de cambios
        </h2>
        <Card>
          {log.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted-foreground">Todavía no hay cambios registrados.</p>
          ) : (
            <ul>
              {log.map((l, i) => (
                <li
                  key={l.id}
                  className={cn("flex flex-wrap justify-between gap-2 px-5 py-3.5 text-sm", i > 0 && "border-t border-[#EEF2F8]")}
                >
                  <span>
                    <strong>{l.who}</strong> {l.summary}
                  </span>
                  <time dateTime={l.at} className="text-[13px] text-muted-foreground">
                    {dateFmt.format(new Date(l.at))}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}

function InviteForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteUser, { status: "idle" });
  const [role, setRoleValue] = useState<Role>("admin");

  if (state.status === "ok") {
    return (
      <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-ok-bg px-5 py-4 text-sm font-medium text-ok">
        Invitación enviada a {state.email}. Le llegará un correo para crear su contraseña.
        <button type="button" onClick={onDone} className={btn.soft}>
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3.5 rounded-[18px] border-2 border-primary bg-white p-5">
      <div className="flex flex-wrap items-end gap-3.5">
        <label className={cn(field.label, "flex-[2_1_220px]")}>
          Correo
          <input name="email" type="email" required placeholder="nombre@correo.com" className={field.input} />
        </label>
        <label className={cn(field.label, "flex-[2_1_200px]")}>
          Nombre
          <input name="name" required placeholder="Cómo aparece en el panel" className={field.input} />
        </label>
        <label className={cn(field.label, "flex-[1_1_150px]")}>
          Rol
          <select name="role" value={role} onChange={(e) => setRoleValue(e.target.value as Role)} className={field.select}>
            <option value="admin">Admin</option>
            <option value="superadmin">Superadmin</option>
          </select>
        </label>
      </div>
      {role === "admin" && (
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <legend className="mb-1 text-sm font-medium">Puede administrar</legend>
          {allAreas.map((a) => (
            <label key={a} className={field.check}>
              <input type="checkbox" name="areas" value={a} className={field.checkbox} />
              {areaLabels[a]}
            </label>
          ))}
        </fieldset>
      )}
      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn(btn.dark, "self-start")}>
        {pending ? "Enviando…" : "Enviar invitación"}
      </button>
    </form>
  );
}
