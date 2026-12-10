"use client";

import { useState } from "react";
import { ProductCard } from "@/components/shop/ProductCard";
import { techCategories, type Product, type TechCategory } from "@/data/catalog";
import { cn } from "@/lib/utils";

/** Vista previa de la tienda en /tecnologia: pestañas locales Accesorios / Repuestos. */
export function TechStorePreview({ products }: { products: Product[] }) {
  const [tab, setTab] = useState<TechCategory>("accesorios");
  const visible = products.filter((p) => p.category === tab).slice(0, 4);
  return (
    <>
      <div
        role="tablist"
        aria-label="Categorías"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-border bg-card p-1.5"
      >
        {techCategories.map((c) => {
          const on = c.slug === tab;
          return (
            <button
              key={c.slug}
              type="button"
              role="tab"
              id={`tab-${c.slug}`}
              aria-selected={on}
              aria-controls="tienda-panel"
              onClick={() => setTab(c.slug)}
              className={cn(
                "min-h-11 cursor-pointer rounded-[11px] px-[18px] text-[15px] font-semibold",
                on ? "bg-sky text-[#04122E]" : "text-soft",
              )}
            >
              {c.name}
            </button>
          );
        })}
      </div>
      <div
        id="tienda-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="order-last grid w-full grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-5"
      >
        {visible.map((p) => (
          <ProductCard key={p.slug} product={p} variant="tech" />
        ))}
      </div>
    </>
  );
}
