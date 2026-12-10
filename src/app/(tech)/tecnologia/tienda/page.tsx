import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoryTabs } from "@/components/shop/CategoryTabs";
import { ProductCard } from "@/components/shop/ProductCard";
import { BreadcrumbJsonLd, ItemListJsonLd } from "@/components/seo/JsonLd";
import { isTechCategory, techCategories } from "@/data/catalog";
import { getCatalog } from "@/db/queries";

export const metadata: Metadata = {
  title: "Tienda tech: accesorios y repuestos",
  description: "Accesorios y repuestos para portátiles, PC, celulares y consolas en TecniFlow.",
  alternates: { canonical: "/tecnologia/tienda" },
};

type SearchParams = PageProps<"/tecnologia/tienda">["searchParams"];

const tabs = [
  { key: "todo", name: "Todo", href: "/tecnologia/tienda" },
  ...techCategories.map((c) => ({ key: c.slug, name: c.name, href: `/tecnologia/tienda?categoria=${c.slug}` })),
];

/** Pestañas + productos filtrados por ?categoria=. Es la única parte que depende de la URL. */
async function Results({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).categoria;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const cat = value && isTechCategory(value) ? value : "todo";
  return <Catalog cat={cat} />;
}

async function Catalog({ cat }: { cat: string }) {
  const techProducts = await getCatalog("tech");
  const products = cat === "todo" ? techProducts : techProducts.filter((p) => p.category === cat);
  return (
    <>
      <CategoryTabs label="Categorías" items={tabs} active={cat} variant="tech" />
      <div className="order-last grid w-full grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-5">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} variant="tech" />
        ))}
      </div>
    </>
  );
}

export default async function TiendaTechPage({ searchParams }: PageProps<"/tecnologia/tienda">) {
  const techProducts = await getCatalog("tech");
  return (
    <main className="mx-auto max-w-[1240px] px-5 py-12 sm:px-6 sm:py-20">
      <ItemListJsonLd name="Accesorios y repuestos" items={techProducts} path="/tecnologia/tienda" />
      <BreadcrumbJsonLd
        items={[
          { name: "Tecnología", path: "/tecnologia" },
          { name: "Tienda", path: "/tecnologia/tienda" },
        ]}
      />
      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-8">
        <div className="flex flex-col gap-2.5">
          <span className="font-mono text-[13px] text-accent">Tienda tech</span>
          <h1 className="font-display text-[36px] font-bold tracking-[-1px] sm:text-[48px]">Accesorios y repuestos</h1>
        </div>
        <Suspense fallback={<Catalog cat="todo" />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
