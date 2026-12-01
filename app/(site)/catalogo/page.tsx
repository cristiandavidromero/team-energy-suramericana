import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ProductHighlight } from "@/components/catalog/product-highlight";
import { ProductPrice } from "@/components/catalog/product-price";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { PageHeader } from "@/components/primitives/page-header";
import { Rivets } from "@/components/primitives/rivets";
import { Section, SectionHeader } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { catalogPage } from "@/content/catalog";
import { whatsappUrl } from "@/content/site";
import { getProducts, quoteLinks, type Product } from "@/lib/catalog";

export const metadata: Metadata = {
  alternates: { canonical: "/catalogo" },
  title: catalogPage.title,
  description: catalogPage.description,
};

export default function CatalogPage() {
  const products = getProducts();
  const { help } = catalogPage;

  return (
    <>
      <PageHeader
        title={catalogPage.title}
        lead={catalogPage.lead}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo TESA" }]}
      />

      <Section aria-label="Productos">
        {products.length > 0 ? (
          <ul className="flex flex-col gap-10">
            {products.map((product, i) => (
              <li key={product.slug}>
                <ProductPlate product={product} priority={i === 0} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lead text-muted-foreground">
            Estamos actualizando el catálogo. Escríbanos por WhatsApp para conocer los equipos.
          </p>
        )}
      </Section>

      <Section tone="paper" aria-labelledby="ayuda-catalogo">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader id="ayuda-catalogo" title={help.title} lead={help.text} />
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <a
              href={whatsappUrl(help.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              <WhatsAppIcon data-icon="inline-start" />
              Preguntar por WhatsApp
            </a>
            <Link href="/academia" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Aprender en la Academia
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}

function ProductPlate({ product, priority }: { product: Product; priority: boolean }) {
  const [photo] = product.fotos;
  const href = `/catalogo/${product.slug}`;

  return (
    <article
      aria-labelledby={`${product.slug}-title`}
      className="relative grid overflow-hidden rounded-md border border-white/15 bg-navy-950 text-white xl:grid-cols-12"
    >
      <div className="relative aspect-[4/3] xl:col-span-7">
        <Image
          src={photo.archivo}
          alt={photo.descripcion}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 58vw, 100vw"
          className="object-cover"
        />
        {product.nota_fotos && (
          <p className="absolute bottom-3 left-3 rounded-sm bg-navy-950/85 px-2.5 py-1 text-xs text-white/85">
            {product.nota_fotos}
          </p>
        )}
      </div>

      <div className="relative flex flex-col p-7 sm:p-10 xl:col-span-5">
        <Rivets />
        <p className="text-white/65">{product.tipo}</p>
        <h2 id={`${product.slug}-title`} translate="no" className="mt-2 text-headline">
          <Link href={href} className="transition-colors hover:text-sun-300">
            {product.nombre}
          </Link>
        </h2>
        <p className="mt-5 leading-relaxed text-white/80">{product.resumen}</p>

        {product.destacado && (
          <div className="mt-8 border-t border-white/10 pt-6">
            <ProductHighlight highlight={product.destacado} />
          </div>
        )}

        <div className="mt-auto pt-10">
          <ProductPrice price={product.precio} />
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={quoteLinks(product).whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Cotizar ${product.nombre} por WhatsApp`}
              className={buttonVariants({ size: "lg" })}
            >
              <WhatsAppIcon data-icon="inline-start" />
              Cotizar
            </a>
            <Link
              href={href}
              aria-label={`Ver el producto ${product.nombre}`}
              className={buttonVariants({ variant: "inverse", size: "lg" })}
            >
              Ver el producto
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
