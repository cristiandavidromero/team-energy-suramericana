import type { Metadata } from "next";
import Link from "next/link";

import { ChapterCover } from "@/components/academia/diagrams";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { buttonVariants } from "@/components/ui/button";
import { pageMetadata } from "@/lib/page-metadata";
import { getChapters } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/academia/articulos", (await getSection("pagina_academia")).articulos.buscadores);
}

export default async function ArticlesPage() {
  const [chapters, { articulos: content }] = await Promise.all([getChapters(), getSection("pagina_academia")]);

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[
          { label: "Inicio", href: "/" },
          { label: "Academia", href: "/academia" },
          { label: "Artículos técnicos" },
        ]}
      />

      <section aria-label="Capítulos">
        <Container size="wide">
          <ol className="divide-y divide-border">
            {chapters.map((chapter) => (
              <li key={chapter.slug}>
                <article
                  aria-labelledby={`${chapter.slug}-title`}
                  className="grid gap-8 py-14 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-20"
                >
                  {chapter.diagram && (
                    <div className="relative isolate overflow-hidden rounded-md border border-white/10 bg-navy-950 p-6 sm:p-10 lg:col-span-6">
                      <div aria-hidden className="absolute inset-0 -z-10 texture-cells opacity-60" />
                      <ChapterCover name={chapter.diagram} className="w-full" />
                    </div>
                  )}
                  <div className={chapter.diagram ? "lg:col-span-5 lg:col-start-8" : "lg:col-span-8"}>
                    <p className="text-eyebrow text-sun-500">Capítulo {chapter.number}</p>
                    <h2 id={`${chapter.slug}-title`} className="mt-3 text-headline">
                      <Link href={`/academia/articulos/${chapter.slug}`} className="transition-colors hover:text-sun-300">
                        {chapter.title}
                      </Link>
                    </h2>
                    <p className="mt-5 text-lead text-muted-foreground">{chapter.summary}</p>
                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                      <Link
                        href={`/academia/articulos/${chapter.slug}`}
                        aria-label={`Leer el capítulo ${chapter.number}: ${chapter.title}`}
                        className={buttonVariants({ variant: "outline", size: "lg" })}
                      >
                        Leer el capítulo {chapter.number}
                      </Link>
                      <span className="text-sm text-muted-foreground">{chapter.minutes} min de lectura</span>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
