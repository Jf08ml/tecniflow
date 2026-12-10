import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSkeleton } from "@/components/admin/ui";
import { TeamBoard } from "@/components/admin/users/TeamBoard";
import { getAuditLog, getTeam } from "@/db/admin-queries";
import { requireSuperadminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Usuarios y roles" };

export default function UsersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Users />
    </Suspense>
  );
}

async function Users() {
  const me = await requireSuperadminPage();
  const [team, log] = await Promise.all([getTeam(), getAuditLog(30)]);
  return (
    <TeamBoard
      meId={me.id}
      team={team.map((m) => ({ id: m.id, name: m.name, email: m.email, role: m.role, areas: m.scopes.map((s) => s.area) }))}
      log={log.map((l) => ({
        id: l.id,
        who: l.user?.name ?? "Usuario eliminado",
        summary: l.summary,
        at: l.createdAt.toISOString(),
      }))}
    />
  );
}
