import { site } from "@/lib/site";
import type { Product } from "@/data/catalog";

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // JSON-LD: se escapa "<" para que ningún texto cierre la etiqueta <script>.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function LocalBusinessJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: site.name,
        description: site.description,
        url: site.url,
        image: `${site.url}/brand/logo-fondo-blanco.jpg`,
        telephone: `+${site.countryCode} ${site.phone}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: site.address,
          addressLocality: "Neiva",
          addressRegion: "Huila",
          addressCountry: "CO",
        },
        sameAs: site.social.map((s) => s.url),
      }}
    />
  );
}

export function ItemListJsonLd({ name, items, path }: { name: string; items: Product[]; path: string }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name,
        url: `${site.url}${path}`,
        itemListElement: items.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.name,
        })),
      }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((it, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: it.name,
          item: `${site.url}${it.path}`,
        })),
      }}
    />
  );
}

export function ServicesJsonLd({ services }: { services: { name: string; description: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": services.map((s) => ({
          "@type": "Service",
          name: s.name,
          description: s.description,
          provider: { "@type": "LocalBusiness", name: site.name },
        })),
      }}
    />
  );
}
