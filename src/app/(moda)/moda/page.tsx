import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Ruler, Truck } from "lucide-react";
import { CatalogFilter } from "@/components/moda/CatalogFilter";
import { NewsletterForm } from "@/components/moda/NewsletterForm";
import { ItemListJsonLd } from "@/components/seo/JsonLd";
import { formatPrice, modaCategories } from "@/data/catalog";
import { getCatalog, getStoreSettings } from "@/db/queries";
import { openGraphBase, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Ropa y Moda urbana",
  description: "Hoodies, camisetas, joggers y gorras con estilo urbano. Nueva colección TecniFlow Wear.",
  alternates: { canonical: "/moda" },
  openGraph: { ...openGraphBase, title: "TecniFlow Wear — Ropa y Moda", url: "/moda" },
};

const slotLabel = "font-mono text-xs text-muted-foreground";

const benefits = [
  { icon: Truck, title: "Envíos", text: `A ${site.city} y alrededores.` },
  { icon: Ruler, title: "Guía de tallas", text: "Te ayudamos a elegir por WhatsApp." },
];

export default async function ModaPage() {
  const [modaProducts, { season, dropName }] = await Promise.all([getCatalog("moda"), getStoreSettings()]);
  const featured = modaProducts[0];
  return (
    <main>
      <ItemListJsonLd name="Lo más buscado" items={modaProducts} path="/moda" />

      {/* HERO EDITORIAL */}
      <section
        id="nuevo"
        className="mx-auto flex max-w-[1280px] scroll-mt-4 flex-wrap items-stretch gap-10 px-5 pt-10 pb-14 sm:px-6 sm:pt-14 sm:pb-[88px]"
      >
        <div className="flex min-w-0 flex-[1_1_440px] flex-col justify-between gap-8 sm:py-6">
          <span className="font-mono text-[13px] tracking-[1px] text-link">NUEVA COLECCIÓN{season && ` · ${season.toUpperCase()}`}</span>
          <h1 className="font-display text-[clamp(52px,7.4vw,112px)] leading-[0.92] font-extrabold tracking-[-3px] uppercase">
            Viste
            <br />
            en <span className="text-sky">flow</span>.
          </h1>
          <p className="max-w-[420px] text-lg leading-relaxed text-muted-foreground">
            Prendas cómodas, cortes urbanos y colores que combinan con todo. Hechas para el día a día.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="#catalogo"
              className="flex h-[54px] items-center gap-2.5 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground"
            >
              Comprar ahora <ArrowRight aria-hidden="true" className="size-[18px]" />
            </Link>
            <Link
              href="#lookbook"
              className="flex h-[54px] items-center rounded-full border-[1.5px] border-primary px-7 text-base font-semibold"
            >
              Ver lookbook
            </Link>
          </div>
        </div>
        <div className="grid min-w-0 flex-[1.3_1_520px] grid-cols-5 grid-rows-[200px_200px] gap-3.5 sm:grid-rows-[280px_280px]">
          <div className="photo-slot relative col-span-3 row-span-2 grid place-items-center rounded-[28px]">
            <span className={slotLabel}>Foto principal: modelo con hoodie</span>
            {featured && (
              <span className="absolute bottom-[18px] left-[18px] flex flex-col gap-0.5 rounded-2xl bg-white px-4 py-3">
                <span className="text-sm font-semibold">{featured.name}</span>
                <span className="text-[13px] text-muted-foreground">{formatPrice(featured.price)}</span>
              </span>
            )}
          </div>
          <div className="col-span-2 flex flex-col justify-end rounded-[28px] bg-sky p-[22px] text-[#04122E]">
            <span className="font-display text-[22px] leading-[1.05] font-extrabold sm:text-[28px]">
              {dropName ? "Drop" : "Lo"}
              <br />
              {dropName || "nuevo"}
            </span>
            <span className="mt-1.5 text-sm">{dropName ? "Unidades limitadas" : "Recién llegado a la tienda"}</span>
          </div>
          <div className="photo-slot col-span-2 grid place-items-center rounded-[28px]">
            <span className={slotLabel}>Foto: detalle prenda</span>
          </div>
        </div>
      </section>

      {/* CATEGORÍAS */}
      <section aria-labelledby="cat-t" className="mx-auto max-w-[1280px] px-5 pb-14 sm:px-6 sm:pb-24">
        <h2 id="cat-t" className="mb-6 font-display text-[28px] font-bold tracking-[-1px] sm:text-[32px]">
          Compra por categoría
        </h2>
        <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] sm:overflow-visible sm:px-0">
          {modaCategories.map((c) => (
            <Link
              key={c.slug}
              href={`/moda/${c.slug}`}
              className="flex w-[64vw] max-w-[260px] shrink-0 snap-start flex-col gap-3.5 text-foreground sm:w-auto sm:max-w-none"
            >
              <span className={`photo-slot grid aspect-[4/5] place-items-center rounded-3xl ${slotLabel}`}>Foto</span>
              <span className="flex items-center justify-between text-lg font-semibold">
                {c.name}
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* CATÁLOGO */}
      <section id="catalogo" aria-labelledby="prod-t" className="scroll-mt-4 border-y border-border bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-end justify-between gap-x-5 gap-y-8 px-5 py-14 sm:px-6 sm:py-[88px]">
          <h2 id="prod-t" className="font-display text-[32px] font-bold tracking-[-1px] sm:text-[40px]">
            Lo más buscado
          </h2>
          <CatalogFilter products={modaProducts} headingId="prod-t" />
        </div>
      </section>

      {/* LOOKBOOK */}
      <section id="lookbook" aria-labelledby="lb-t" className="mx-auto max-w-[1280px] scroll-mt-4 px-5 py-14 sm:px-6 sm:py-24">
        <div className="flex flex-wrap items-center gap-10 rounded-[36px] bg-[#0A1F5C] p-7 text-white sm:p-14">
          <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-[18px]">
            <span className="font-mono text-[13px] tracking-[1px] text-[#9BE7FF]">LOOKBOOK</span>
            <h2 id="lb-t" className="font-display text-[clamp(36px,4.4vw,56px)] leading-none font-extrabold tracking-[-1.5px]">
              Hecho para
              <br />
              moverte.
            </h2>
            <p className="max-w-[400px] text-[17px] leading-relaxed text-[#D3E2FF]">
              Mira cómo combinar las prendas de la colección y arma tu outfit.
            </p>
            <Link href="#catalogo" className="flex h-[52px] items-center self-start rounded-full bg-white px-6 font-bold text-[#0A1F5C]">
              Ver outfits
            </Link>
          </div>
          <div className="grid min-w-0 flex-[1.4_1_460px] grid-cols-3 gap-3.5">
            {["Look 01", "Look 02", "Look 03"].map((l, i) => (
              <div
                key={l}
                className={`grid aspect-[3/4] place-items-center rounded-[22px] bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.10)_0_14px,rgba(255,255,255,0.05)_14px_28px)] font-mono text-xs text-[#D3E2FF] ${i === 1 ? "mt-9" : ""}`}
              >
                {l}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFICIOS */}
      <section aria-label="Información de compra" className="mx-auto max-w-[1280px] px-5 pb-14 sm:px-6 sm:pb-24">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-4 rounded-[22px] border border-border bg-white p-[26px]">
              <Icon aria-hidden="true" className="size-[26px] shrink-0 text-link" />
              <div>
                <h3 className="text-[17px] font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-normal text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section aria-labelledby="nl-t" className="mx-auto max-w-[1280px] px-5 pb-14 sm:px-6 sm:pb-24">
        <div className="flex flex-wrap items-center justify-between gap-7 rounded-[32px] bg-tint p-7 sm:p-12">
          <div className="flex flex-[1_1_360px] flex-col gap-2">
            <h2 id="nl-t" className="font-display text-[28px] font-extrabold tracking-[-1px] sm:text-[32px]">
              Entérate primero de cada drop
            </h2>
            <p className="text-base text-soft">Te avisamos cuando lleguen prendas nuevas.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </main>
  );
}
