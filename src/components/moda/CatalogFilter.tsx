"use client";

import { useState } from "react";
import { ProductCard } from "@/components/shop/ProductCard";
import { modaCategories, type ModaCategory, type Product } from "@/data/catalog";
import { cn } from "@/lib/utils";

type Filter = "todo" | ModaCategory;

/** "Lo más buscado" en /moda: chips de filtro locales. Cada categoría tiene además su URL /moda/[categoria]. */
export function CatalogFilter({ products, headingId }: { products: Product[]; headingId: string }) {
  const [filter, setFilter] = useState<Filter>("todo");
  const visible = filter === "todo" ? products : products.filter((p) => p.category === filter);
  const chips: { key: Filter; name: string }[] = [{ key: "todo", name: "Todo" }, ...modaCategories.map((c) => ({ key: c.slug, name: c.name }))];

  return (
    <>
      <div role="group" aria-labelledby={headingId} className="flex flex-wrap gap-2">
        {chips.map((c) => {
          const on = c.key === filter;
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(c.key)}
              className={cn(
                "min-h-11 cursor-pointer rounded-full border-[1.5px] px-[18px] text-[15px] font-semibold",
                on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white text-foreground",
              )}
            >
              {c.name}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="order-last grid w-full grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-5 gap-y-7">
        {visible.map((p) => (
          <ProductCard key={p.slug} product={p} variant="moda" />
        ))}
      </div>
    </>
  );
}
