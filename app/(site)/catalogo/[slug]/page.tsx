import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { productCrumbs, ProductView } from "@/components/catalog/product-view";
import { PageHeader } from "@/components/primitives/page-header";
import { getProducts } from "@/lib/server/site-collections";
import { getRedirect, getSection } from "@/lib/server/site-content";

type Props = PageProps<"/catalogo/[slug]">;

const findProduct = async (slug: string) => (await getProducts()).find((product) => product.slug === slug);

// Cache Components exige al menos una ruta: si no hay productos, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getProducts()).map((product) => ({ slug: product.slug }));
  return params.length > 0 ? params : [{ slug: "sin-productos" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await findProduct((await params).slug);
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
  // No la quite: hace que la plantilla venza con los productos (ver /proyectos/[slug]).
  await getProducts();

  return (
    <Suspense fallback={<PageHeader title="Cargando producto…" crumbs={productCrumbs} />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) {
    const current = await getRedirect("producto", slug);
    if (current) permanentRedirect(`/catalogo/${current}`);
    notFound();
  }
  return <ProductView product={product} company={await getSection("empresa")} />;
}
