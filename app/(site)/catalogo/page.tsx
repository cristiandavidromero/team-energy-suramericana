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
import type { Product } from "@/lib/catalog";
import { quoteLinks, whatsappUrl, type Company } from "@/lib/company";
import { pageMetadata } from "@/lib/page-metadata";
import { getProducts } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/catalogo", (await getSection("pagina_catalogo")).buscadores);
}

export default async function CatalogPage() {
  const [products, content, company] = await Promise.all([
    getProducts(),
    getSection("pagina_catalogo"),
    getSection("empresa"),
  ]);
  const { ayuda } = content;

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo TESA" }]}
      />

      <Section aria-label="Productos">
        {products.length > 0 ? (
          <ul className="flex flex-col gap-10">
            {products.map((product, i) => (
              <li key={product.slug}>
                <ProductPlate product={product} company={company} priority={i === 0} />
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
          <SectionHeader id="ayuda-catalogo" title={ayuda.titulo} lead={ayuda.texto} />
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <a
              href={whatsappUrl(company, ayuda.whatsapp)}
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

type ProductPlateProps = { product: Product; company: Company; priority: boolean };

function ProductPlate({ product, company, priority }: ProductPlateProps) {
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
              href={quoteLinks(company, product).whatsapp}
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
