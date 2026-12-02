import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { productCrumbs, ProductView } from "@/components/catalog/product-view";
import { PageHeader } from "@/components/primitives/page-header";
import type { Product } from "@/lib/catalog";
import type { Company } from "@/lib/company";
import { getProducts } from "@/lib/server/site-collections";
import { getRedirect, getSection } from "@/lib/server/site-content";

type Props = PageProps<"/catalogo/[slug]">;

// Cache Components exige al menos una ruta: si no hay productos, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getProducts()).map((product) => ({ slug: product.slug }));
  return params.length > 0 ? params : [{ slug: "sin-productos" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getProducts()).find((item) => item.slug === slug);
  if (!product) return {};
  return {
    title: `${product.nombre}: ${product.tipo.toLowerCase()}`,
    description: product.resumen,
    alternates: { canonical: `/catalogo/${product.slug}` },
    openGraph: { images: [{ url: product.fotos[0].archivo, alt: product.fotos[0].descripcion }] },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default async function ProductPage({ params }: Props) {
  // Todos los datos se leen aquí, antes de conocer la dirección (ver /proyectos/[slug]).
  const [products, company] = await Promise.all([getProducts(), getSection("empresa")]);

  return (
    <Suspense fallback={<PageHeader title="Cargando producto…" crumbs={productCrumbs} />}>
      <ProductDetail params={params} products={products} company={company} />
    </Suspense>
  );
}

type ProductDetailProps = Pick<Props, "params"> & { products: Product[]; company: Company };

async function ProductDetail({ params, products, company }: ProductDetailProps) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) {
    const current = await getRedirect("producto", slug);
    if (current) permanentRedirect(`/catalogo/${current}`);
    notFound();
  }
  return <ProductView product={product} company={company} />;
}
