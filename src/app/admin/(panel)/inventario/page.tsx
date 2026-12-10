import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { InventoryBoard } from "@/components/admin/inventory/InventoryBoard";
import { PageSkeleton } from "@/components/admin/ui";
import { getCategories, getInventory } from "@/db/admin-queries";
import type { Store } from "@/db/schema";
import { storeLabels, storesFor } from "@/lib/auth/permissions";
import { requireAdminPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Inventario" };

export default function InventoryPage({ searchParams }: PageProps<"/admin/inventario">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Inventory searchParams={searchParams} />
    </Suspense>
  );
}

async function Inventory({ searchParams }: Pick<PageProps<"/admin/inventario">, "searchParams">) {
  const admin = await requireAdminPage();
  const stores = storesFor(admin);
  if (stores.length === 0) redirect("/admin");

  const requested = (await searchParams).tienda;
  const active: Store = stores.includes(requested as Store) ? (requested as Store) : stores[0];

  // Solo se consultan las tiendas que la persona puede administrar.
  const [products, categories] = await Promise.all([getInventory(stores), getCategories([active])]);

  return (
    <InventoryBoard
      key={active}
      store={active}
      stores={stores.map((s) => ({ store: s, label: storeLabels[s], count: products.filter((p) => p.store === s).length }))}
      products={products.filter((p) => p.store === active)}
      categories={categories}
    />
  );
}
