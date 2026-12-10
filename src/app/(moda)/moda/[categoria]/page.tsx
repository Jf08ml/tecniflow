import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryTabs } from "@/components/shop/CategoryTabs";
import { ProductCard } from "@/components/shop/ProductCard";
import { BreadcrumbJsonLd, ItemListJsonLd } from "@/components/seo/JsonLd";
import { isModaCategory, modaCategories } from "@/data/catalog";
import { getCatalog } from "@/db/queries";

export function generateStaticParams() {
  return modaCategories.map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/moda/[categoria]">): Promise<Metadata> {
  const { categoria } = await params;
  const cat = modaCategories.find((c) => c.slug === categoria);
  if (!cat) return {};
  return {
    title: `${cat.name} urbanos`,
    description: `${cat.name} TecniFlow Wear: cortes urbanos, cómodos y para el día a día.`,
    alternates: { canonical: `/moda/${cat.slug}` },
  };
}

export default async function ModaCategoriaPage({ params }: PageProps<"/moda/[categoria]">) {
  const { categoria } = await params;
  if (!isModaCategory(categoria)) notFound();
  const cat = modaCategories.find((c) => c.slug === categoria)!;
  const products = (await getCatalog("moda")).filter((p) => p.category === categoria);
  const tabs = modaCategories.map((c) => ({ key: c.slug, name: c.name, href: `/moda/${c.slug}` }));

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-6 sm:py-20">
      <ItemListJsonLd name={cat.name} items={products} path={`/moda/${cat.slug}`} />
      <BreadcrumbJsonLd
        items={[
          { name: "Ropa y Moda", path: "/moda" },
          { name: cat.name, path: `/moda/${cat.slug}` },
        ]}
      />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2.5">
          <span className="font-mono text-[13px] tracking-[1px] text-link">TECNIFLOW WEAR</span>
          <h1 className="font-display text-[44px] leading-[0.95] font-extrabold tracking-[-2px] uppercase sm:text-[64px]">
            {cat.name}
          </h1>
        </div>
        <CategoryTabs label="Categorías" items={tabs} active={cat.slug} variant="moda" />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-5 gap-y-7">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} variant="moda" />
        ))}
      </div>
    </main>
  );
}
