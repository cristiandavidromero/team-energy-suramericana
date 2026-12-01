import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckIcon, DownloadIcon } from "lucide-react";

import { ConnectionDiagram } from "@/components/catalog/connection-diagram";
import { ProductHighlight } from "@/components/catalog/product-highlight";
import { ProductPrice } from "@/components/catalog/product-price";
import { MarkdownBody } from "@/components/content/markdown-body";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { getProduct, getProducts, quoteLinks, type Product } from "@/lib/catalog";
import { formatReviewed } from "@/lib/content-files";
import { cn } from "@/lib/utils";

const crumbs = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo TESA", href: "/catalogo" },
];

// Cache Components exige al menos una ruta: si no hay productos, se usa una que responde "no encontrado".
export function generateStaticParams() {
  const params = getProducts().map((product) => ({ slug: product.slug }));
  return params.length > 0 ? params : [{ slug: "sin-productos" }];
}

export async function generateMetadata({ params }: PageProps<"/catalogo/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  return {
    title: `${product.nombre}: ${product.tipo.toLowerCase()}`,
    description: product.resumen,
    alternates: { canonical: `/catalogo/${product.slug}` },
    openGraph: { images: [{ url: product.fotos[0].archivo, alt: product.fotos[0].descripcion }] },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default function ProductPage({ params }: PageProps<"/catalogo/[slug]">) {
  return (
    <Suspense fallback={<PageHeader title="Cargando producto…" crumbs={crumbs} />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({ params }: { params: PageProps<"/catalogo/[slug]">["params"] }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const quote = quoteLinks(product);
  const specs = [{ dato: "Tipo", valor: product.tipo }, ...product.ficha];

  return (
    <>
      <PageHeader title={product.nombre} lead={product.resumen} crumbs={[...crumbs, { label: product.nombre }]}>
        {product.destacado && (
          <div className="mt-8">
            <ProductHighlight highlight={product.destacado} />
          </div>
        )}
      </PageHeader>

      <section aria-label="Fotos y ficha técnica" className="py-14 sm:py-20">
        <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <ProductPhotos photos={product.fotos} note={product.nota_fotos} />
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-heading text-xl font-bold">Ficha técnica</h2>
            <dl className="mt-6 divide-y divide-border border-y border-border">
              {specs.map((spec) => (
                <div key={spec.dato} className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                  <dt className="text-muted-foreground">{spec.dato}</dt>
                  <dd className="font-medium">{spec.valor}</dd>
                </div>
              ))}
            </dl>

            {product.caracteristicas.length > 0 && (
              <>
                <h2 className="mt-10 font-heading text-xl font-bold">Características</h2>
                <ul className="mt-5 flex flex-col gap-3">
                  {product.caracteristicas.map((item) => (
                    <li key={item} className="flex gap-3 leading-snug">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-sun-500" strokeWidth={2.5} />
                      {item}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-10 border-t border-border pt-8">
              <ProductPrice price={product.precio} />
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={quote.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "lg" })}
                >
                  <WhatsAppIcon data-icon="inline-start" />
                  Cotizar por WhatsApp
                </a>
                <Link href={quote.form} className={buttonVariants({ variant: "outline", size: "lg" })}>
                  Cotizar por formulario
                </Link>
              </div>
              {product.pdf && (
                <a
                  href={product.pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 font-medium underline underline-offset-4 hover:text-sun-300"
                >
                  <DownloadIcon aria-hidden className="size-4" />
                  Ficha técnica (PDF)
                </a>
              )}
              <p className="mt-6 text-sm text-muted-foreground">
                Información revisada el{" "}
                <time dateTime={product.revisado}>{formatReviewed(product.revisado)}</time>.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {product.entradas.length > 0 && product.salidas.length > 0 && (
        <Section tone="paper" aria-labelledby="conexion">
          <h2 id="conexion" className="mb-12 text-headline">
            Cómo se conecta
          </h2>
          <ConnectionDiagram product={product.nombre} inputs={product.entradas} outputs={product.salidas} />
        </Section>
      )}

      {(product.usos.length > 0 || product.body) && (
        <Section aria-label="Usos y recomendaciones">
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
            {product.usos.length > 0 && (
              <div className="lg:col-span-4">
                <h2 className="text-title sm:text-[1.875rem]">Dónde puede usarse</h2>
                <ul className="mt-6 divide-y divide-border border-y border-border">
                  {product.usos.map((use) => (
                    <li key={use} className="py-3.5 text-lg">
                      {use}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {product.body && (
              <div className={cn("max-w-[46rem]", product.usos.length > 0 ? "lg:col-span-7 lg:col-start-6" : "lg:col-span-8")}>
                <MarkdownBody markdown={product.body} />
              </div>
            )}
          </div>
        </Section>
      )}
    </>
  );
}

function ProductPhotos({ photos, note }: { photos: Product["fotos"]; note?: string }) {
  return (
    <figure>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li
            key={photo.archivo}
            className={cn(
              "relative overflow-hidden rounded-md bg-navy-900",
              i === 0 ? "col-span-full aspect-[4/3]" : "aspect-[3/2]",
              // En celular, si la última miniatura queda sola, ocupa toda la fila.
              i > 0 && i === photos.length - 1 && i % 2 === 1 && "max-sm:col-span-full",
            )}
          >
            <Image
              src={photo.archivo}
              alt={photo.descripcion}
              fill
              priority={i === 0}
              sizes={i === 0 ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 19vw, (min-width: 640px) 33vw, 50vw"}
              className="object-cover"
            />
          </li>
        ))}
      </ul>
      {note && <figcaption className="mt-4 text-sm text-muted-foreground">{note}</figcaption>}
    </figure>
  );
}
