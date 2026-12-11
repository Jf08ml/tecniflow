import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/shop/ProductView";
import { getProduct, getProductSlugs } from "@/db/queries";
import { openGraphBase } from "@/lib/site";

export async function generateStaticParams() {
  return (await getProductSlugs("moda")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/moda/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct("moda", slug);
  if (!product) return {};
  const path = `/moda/producto/${slug}`;
  const description = product.seoDescription || product.description.slice(0, 160) || product.meta;
  return {
    title: product.seoTitle || product.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...openGraphBase,
      title: product.name,
      description,
      url: path,
      ...(product.images[0] && { images: [{ url: product.images[0].url, alt: product.images[0].alt }] }),
    },
  };
}

export default async function ModaProductPage({ params }: PageProps<"/moda/producto/[slug]">) {
  const { slug } = await params;
  const product = await getProduct("moda", slug);
  if (!product) notFound();
  return (
    <ProductView
      product={product}
      path={`/moda/producto/${slug}`}
      crumbs={[
        { name: "Ropa y Moda", path: "/moda" },
        { name: product.category.name, path: `/moda/${product.category.slug}` },
      ]}
    />
  );
}
