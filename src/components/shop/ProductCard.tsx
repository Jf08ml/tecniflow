import Image from "next/image";
import { Plus } from "lucide-react";
import { formatPrice, type Product } from "@/data/catalog";

/**
 * Tema tech: foto 1:1 dentro de una tarjeta. Tema moda: foto 3:4 con botón "+" encima.
 * El botón de agregar queda listo para conectarse al carrito en la Fase 4.
 */
export function ProductCard({ product, variant }: { product: Product; variant: "tech" | "moda" }) {
  if (variant === "tech") {
    return (
      <article className="flex flex-col gap-3.5 rounded-[22px] border border-border bg-card p-3.5">
        <div className="photo-slot relative grid aspect-square place-items-center rounded-[14px]">
          <ProductPhoto product={product} placeholder="Foto del producto" className="rounded-[14px]" sizes="(max-width: 640px) 90vw, 280px" placeholderClass="text-[#8FA6D3]" />
          {product.tag && <span className="absolute top-2.5 left-2.5 rounded-full bg-[rgba(4,10,28,0.8)] px-2.5 py-1 text-xs font-semibold text-[#9BE7FF]">{product.tag}</span>}
        </div>
        <div className="flex flex-col gap-1 px-1.5">
          <h3 className="text-[17px] font-semibold">{product.name}</h3>
          <span className="text-sm text-muted-foreground">{product.meta}</span>
        </div>
        <div className="flex items-center justify-between px-1.5 pb-1.5">
          <span className="font-display text-lg font-bold">{formatPrice(product.price)}</span>
          <button
            type="button"
            aria-label={`Agregar ${product.name} al carrito`}
            className="grid size-11 cursor-pointer place-items-center rounded-xl bg-primary text-primary-foreground"
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={2.2} />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="flex flex-col gap-3.5">
      <div className="photo-slot relative grid aspect-[3/4] place-items-center rounded-[22px]">
        <ProductPhoto product={product} placeholder="Foto de la prenda" className="rounded-[22px]" sizes="(max-width: 640px) 90vw, 300px" placeholderClass="text-muted-foreground" />
        {product.tag && <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-foreground">{product.tag}</span>}
        <button
          type="button"
          aria-label={`Agregar ${product.name} a la bolsa`}
          className="absolute right-3 bottom-3 grid size-11 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground"
        >
          <Plus aria-hidden="true" className="size-5" strokeWidth={2.2} />
        </button>
      </div>
      <div className="flex justify-between gap-3 px-1">
        <div className="flex flex-col gap-1">
          <h3 className="text-[17px] font-semibold">{product.name}</h3>
          <span className="text-sm text-muted-foreground">{product.meta}</span>
        </div>
        <span className="font-display text-base font-bold whitespace-nowrap">{formatPrice(product.price)}</span>
      </div>
    </article>
  );
}

function ProductPhoto({
  product,
  placeholder,
  className,
  sizes,
  placeholderClass,
}: {
  product: Product;
  placeholder: string;
  className: string;
  sizes: string;
  placeholderClass: string;
}) {
  if (!product.image) return <span className={`font-mono text-xs ${placeholderClass}`}>{placeholder}</span>;
  return <Image src={product.image.url} alt={product.image.alt} fill sizes={sizes} className={`object-cover ${className}`} />;
}