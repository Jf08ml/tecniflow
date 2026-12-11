import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, MessageCircle, Store, Truck } from "lucide-react";
import { PurchaseBox } from "@/components/shop/PurchaseBox";
import { BreadcrumbJsonLd, ProductJsonLd } from "@/components/seo/JsonLd";
import type { ProductDetail } from "@/db/queries";
import { site, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

type Crumb = { name: string; path: string };

/** Ficha de producto para las dos tiendas; el tema lo pone el layout de cada una. */
export function ProductView({ product, path, crumbs }: { product: ProductDetail; path: string; crumbs: Crumb[] }) {
  const isTech = product.store === "tech";
  const back = crumbs[crumbs.length - 1];
  const radius = isTech ? "rounded-[22px]" : "rounded-[28px]";
  const [main, ...rest] = product.images;

  return (
    <main className="mx-auto max-w-[1240px] px-5 py-8 sm:px-6 sm:py-14">
      <ProductJsonLd product={product} path={path} />
      <BreadcrumbJsonLd items={[...crumbs, { name: product.name, path }]} />

      <Link href={back.path} className="mb-6 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft aria-hidden="true" className="size-[18px]" />
        {back.name}
      </Link>

      <div className="flex flex-wrap gap-x-12 gap-y-8">
        <div className="flex min-w-0 flex-[1.2_1_420px] flex-col gap-3">
          <div className={cn("photo-slot relative grid place-items-center overflow-hidden", radius, isTech ? "aspect-square" : "aspect-[4/5]")}>
            {main ? (
              <Image src={main.url} alt={main.alt} fill priority sizes="(max-width: 900px) 100vw, 640px" className="object-cover" />
            ) : (
              <span className="font-mono text-xs text-muted-foreground">Foto del producto</span>
            )}
            {product.tag && (
              <span
                className={cn(
                  "absolute top-4 left-4 rounded-full px-3 py-1.5 text-xs font-semibold",
                  isTech ? "bg-[rgba(4,10,28,0.8)] text-[#9BE7FF]" : "bg-white text-foreground",
                )}
              >
                {product.tag}
              </span>
            )}
          </div>
          {rest.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {rest.slice(0, 6).map((img) => (
                <div key={img.url} className={cn("photo-slot relative aspect-square overflow-hidden", isTech ? "rounded-[14px]" : "rounded-[18px]")}>
                  <Image src={img.url} alt={img.alt} fill sizes="(max-width: 900px) 33vw, 210px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className={cn("font-mono text-[13px] tracking-[1px]", isTech ? "text-accent" : "text-link")}>
              {product.category.name.toUpperCase()}
            </span>
            <h1
              className={cn(
                "font-display leading-[1.02] font-extrabold",
                isTech ? "text-[34px] tracking-[-1px] sm:text-[44px]" : "text-[38px] tracking-[-1.5px] uppercase sm:text-[52px]",
              )}
            >
              {product.name}
            </h1>
            {product.meta && <p className="text-muted-foreground">{product.meta}</p>}
          </div>

          <PurchaseBox
            store={product.store}
            slug={product.slug}
            name={product.name}
            image={main?.url ?? null}
            variants={product.variants}
          />

          {product.description && (
            <section aria-labelledby="desc-t" className="flex flex-col gap-2 border-t border-border pt-6">
              <h2 id="desc-t" className="font-display text-lg font-semibold">
                Descripción
              </h2>
              <p className="leading-relaxed whitespace-pre-line text-soft">{product.description}</p>
            </section>
          )}

          <ul className="flex flex-col gap-3 border-t border-border pt-6 text-[15px] text-soft">
            <li className="flex gap-3">
              <Store aria-hidden="true" className="size-5 shrink-0 text-accent" />
              Recoge gratis en {site.address}, {site.city}.
            </li>
            <li className="flex gap-3">
              <Truck aria-hidden="true" className="size-5 shrink-0 text-accent" />
              Domicilio en Neiva y envíos a todo Colombia.
            </li>
            <li className="flex gap-3">
              <MessageCircle aria-hidden="true" className="size-5 shrink-0 text-accent" />
              <span>
                ¿Dudas?{" "}
                <a href={whatsappLink(`Hola, tengo una pregunta sobre ${product.name}.`)} className="font-semibold text-foreground underline underline-offset-4">
                  Escríbenos por WhatsApp
                </a>
                .
              </span>
            </li>
          </ul>
        </div>
      </div>
    </main>
  );
}
