"use client";

import { startTransition, useMemo, useOptimistic, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Search } from "lucide-react";
import { adjustStock } from "@/actions/admin/inventory";
import { btn, Card, PageHeader, StockBadge } from "@/components/admin/ui";
import { formatPrice } from "@/data/catalog";
import type { CategoryRow, InventoryProduct } from "@/db/admin-queries";
import type { Store } from "@/db/schema";
import { cn } from "@/lib/utils";
import { ProductSheet } from "./ProductSheet";

type StoreTab = { store: Store; label: string; count: number };

export function InventoryBoard({
  store,
  stores,
  products,
  categories,
}: {
  store: Store;
  stores: StoreTab[];
  products: InventoryProduct[];
  categories: CategoryRow[];
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [editing, setEditing] = useState<InventoryProduct | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Stock optimista: el número cambia al instante y la Server Action lo guarda.
  const [optimistic, applyDelta] = useOptimistic(
    products,
    (state, { variantId, delta }: { variantId: string; delta: number }) =>
      state.map((p) => ({
        ...p,
        variants: p.variants.map((v) => (v.id === variantId ? { ...v, stock: Math.max(0, v.stock + delta) } : v)),
      })),
  );

  function changeStock(variantId: string, delta: 1 | -1) {
    setError(null);
    startTransition(async () => {
      applyDelta({ variantId, delta });
      const result = await adjustStock(variantId, delta);
      if (!result.ok) setError(result.error);
    });
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return optimistic
      .filter((p) => !categoryId || p.categoryId === categoryId)
      .flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })))
      .filter(({ product, variant }) => !q || `${product.name} ${variant.sku} ${variant.label}`.toLowerCase().includes(q));
  }, [optimistic, query, categoryId]);

  const allVariants = optimistic.flatMap((p) => p.variants);
  const summary = {
    total: optimistic.length,
    units: allVariants.reduce((sum, v) => sum + v.stock, 0),
    low: allVariants.filter((v) => v.stock > 0 && v.stock <= v.lowStockThreshold).length,
    out: allVariants.filter((v) => v.stock === 0).length,
  };

  return (
    <>
      <PageHeader title="Inventario" description="Controla el stock, los precios y la visibilidad de cada producto.">
        <button type="button" onClick={() => setEditing("new")} className={btn.primary}>
          <Plus aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
          Nuevo producto
        </button>
      </PageHeader>

      {stores.length > 1 && (
        <nav aria-label="Tienda" className="flex flex-wrap gap-2">
          {stores.map((s) => {
            const on = s.store === store;
            return (
              <Link
                key={s.store}
                href={`/admin/inventario?tienda=${s.store}`}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-2.5 rounded-[14px] border-2 px-[18px] text-[15px] font-semibold",
                  on ? "border-[#0A1F5C] bg-[#0A1F5C] text-white" : "border-input bg-white text-foreground",
                )}
              >
                {s.label}
                <span className={cn("rounded-md px-[7px] py-0.5 font-mono text-xs", on ? "bg-white/20" : "bg-[#EEF2F8]")}>
                  {s.count}
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3.5">
        <Stat label="Productos" value={summary.total} />
        <Stat label="Unidades en stock" value={summary.units} />
        <Stat label="Stock bajo (≤ 5)" value={summary.low} warn />
        <Stat label="Agotados" value={summary.out} />
      </dl>

      {error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2.5 border-b border-[#E5EBF4] p-4">
          <label className="flex h-11 flex-[1_1_260px] items-center gap-2 rounded-xl border border-input px-3.5 text-muted-foreground">
            <Search aria-hidden="true" className="size-[18px]" />
            <span className="sr-only">Buscar producto</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o código"
              className="flex-1 bg-transparent text-sm text-foreground outline-none"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Categoría
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-11 rounded-xl border border-input bg-white px-2.5 text-sm text-foreground"
            >
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-sm">
            <thead className="bg-[#F6F8FC] text-left text-xs font-semibold tracking-[0.5px] text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-5 py-3">Producto</th>
                <th scope="col" className="px-3 py-3">Categoría</th>
                <th scope="col" className="px-3 py-3">{store === "moda" ? "Talla y color" : "Variante"}</th>
                <th scope="col" className="px-3 py-3">Precio</th>
                <th scope="col" className="px-3 py-3">Stock</th>
                <th scope="col" className="px-3 py-3">Estado</th>
                <th scope="col" className="px-5 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                    {optimistic.length === 0 ? "Todavía no hay productos en esta tienda." : "Ningún producto coincide con la búsqueda."}
                  </td>
                </tr>
              )}
              {rows.map(({ product, variant }) => (
                <tr key={variant.id} className="border-t border-[#EEF2F8]">
                  <td className="px-5 py-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <Thumb product={product} />
                      <span className="flex min-w-0 flex-col">
                        <span className="font-semibold">
                          {product.name}
                          {!product.visible && <span className="ml-2 text-xs font-medium text-muted-foreground">(oculto)</span>}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">{variant.sku}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">{product.category.name}</td>
                  <td className="px-3 py-3 text-muted-foreground">{variant.label}</td>
                  <td className="px-3 py-3 font-semibold">{formatPrice(variant.price ?? product.basePrice)}</td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Restar una unidad a ${product.name} ${variant.label}`}
                        disabled={variant.stock === 0}
                        onClick={() => changeStock(variant.id, -1)}
                        className="grid size-9 cursor-pointer place-items-center rounded-[10px] border border-input bg-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus aria-hidden="true" className="size-4" />
                      </button>
                      <span aria-live="polite" className="min-w-9 text-center font-mono text-[15px] font-semibold">
                        {variant.stock}
                      </span>
                      <button
                        type="button"
                        aria-label={`Sumar una unidad a ${product.name} ${variant.label}`}
                        onClick={() => changeStock(variant.id, 1)}
                        className="grid size-9 cursor-pointer place-items-center rounded-[10px] border border-input bg-white"
                      >
                        <Plus aria-hidden="true" className="size-4" />
                      </button>
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <StockBadge stock={variant.stock} threshold={variant.lowStockThreshold} />
                  </td>
                  <td className="px-5 py-3">
                    <span className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setEditing(products.find((p) => p.id === product.id) ?? null)}
                        className={btn.soft}
                        aria-label={`Editar ${product.name}`}
                      >
                        Editar
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ProductSheet
        store={store}
        categories={categories}
        product={editing === "new" ? null : editing}
        open={editing !== null}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-[18px] border px-5 py-[18px]",
        warn ? "border-[#F5D3AE] bg-[#FFF4E8] text-warn" : "border-border bg-white",
      )}
    >
      <dt className={cn("text-[13px]", warn ? "text-warn" : "text-muted-foreground")}>{label}</dt>
      <dd className="font-display text-[28px] font-bold">{value}</dd>
    </div>
  );
}

function Thumb({ product }: { product: InventoryProduct }) {
  const img = product.images[0];
  if (!img)
    return (
      <span
        aria-hidden="true"
        className="size-11 shrink-0 rounded-[10px] bg-[repeating-linear-gradient(135deg,#E3EAF4_0_6px,#EDF2F8_6px_12px)]"
      />
    );
  return <Image src={img.url} alt="" width={44} height={44} className="size-11 shrink-0 rounded-[10px] object-cover" />;
}
