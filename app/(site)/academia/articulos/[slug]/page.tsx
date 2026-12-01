import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MarkdownBody } from "@/components/content/markdown-body";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { articlesPage } from "@/content/academy";
import { getChapter, getChapters, type Chapter } from "@/lib/academia";
import { formatReviewed } from "@/lib/content-files";

const crumbs = [
  { label: "Inicio", href: "/" },
  { label: "Academia", href: "/academia" },
  { label: "Artículos técnicos", href: "/academia/articulos" },
];

export function generateStaticParams() {
  return getChapters().map((chapter) => ({ slug: chapter.slug }));
}

export async function generateMetadata({ params }: PageProps<"/academia/articulos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) return {};
  return {
    title: chapter.title,
    description: chapter.summary,
    alternates: { canonical: `/academia/articulos/${chapter.slug}` },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default function ChapterPage({ params }: PageProps<"/academia/articulos/[slug]">) {
  return (
    <Suspense fallback={<PageHeader title="Cargando capítulo…" crumbs={crumbs} />}>
      <ChapterDetail params={params} />
    </Suspense>
  );
}

async function ChapterDetail({ params }: { params: PageProps<"/academia/articulos/[slug]">["params"] }) {
  const { slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();

  const chapters = getChapters();
  const index = chapters.findIndex((c) => c.slug === chapter.slug);
  const prev = chapters[index - 1];
  const next = chapters[index + 1];

  return (
    <>
      <PageHeader
        title={chapter.title}
        lead={chapter.summary}
        crumbs={[...crumbs, { label: `Capítulo ${chapter.number}` }]}
      >
        <p className="mt-8 text-sm text-white/65">
          {chapter.minutes} min de lectura. Revisado el{" "}
          <time dateTime={chapter.reviewed}>{formatReviewed(chapter.reviewed)}</time>.
        </p>
      </PageHeader>

      <Container size="wide" className="grid gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:py-20">
        {chapter.sections.length > 0 && (
          <div className="lg:col-span-4 xl:col-span-3">
            <details className="rounded-md border border-border bg-card lg:hidden">
              <summary className="cursor-pointer px-5 py-4 font-semibold">En este capítulo</summary>
              <div className="px-5 pb-5">
                <SectionLinks sections={chapter.sections} />
              </div>
            </details>
            <nav
              aria-labelledby="indice-capitulo"
              className="sticky top-28 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto lg:block"
            >
              <h2 id="indice-capitulo" className="mb-3 font-semibold">
                En este capítulo
              </h2>
              <SectionLinks sections={chapter.sections} />
            </nav>
          </div>
        )}

        <div className="min-w-0 max-w-[46rem] lg:col-span-8 xl:col-start-5">
          <article>
            <MarkdownBody markdown={chapter.body} />
          </article>

          <footer className="mt-16 border-t border-border pt-8 text-sm leading-relaxed text-muted-foreground">
            {chapter.sources.length > 0 && (
              <>
                <h2 className="font-semibold text-foreground">Fuentes</h2>
                <ul className="mt-3 mb-6 flex flex-col gap-2">
                  {chapter.sources.map((source) => (
                    <li key={source.url}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4 hover:text-sun-300"
                      >
                        {source.titulo}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p>{articlesPage.disclaimer}</p>
          </footer>
        </div>
      </Container>

      {(prev || next) && (
        <nav aria-label="Otros capítulos" className="border-t border-border bg-paper">
          <Container size="wide" className="grid sm:grid-cols-2">
            {prev ? <ChapterLink chapter={prev} label="Capítulo anterior" /> : <span className="hidden sm:block" />}
            {next && (
              <ChapterLink
                chapter={next}
                label="Siguiente capítulo"
                className={prev ? "border-t border-border sm:border-t-0 sm:border-l sm:pl-8 sm:text-right" : "sm:text-right"}
              />
            )}
          </Container>
        </nav>
      )}
    </>
  );
}

function SectionLinks({ sections }: { sections: Chapter["sections"] }) {
  return (
    <ol className="flex flex-col">
      {sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="block py-2 text-[0.9375rem] leading-snug text-muted-foreground transition-colors hover:text-sun-300"
          >
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

function ChapterLink({ chapter, label, className = "" }: { chapter: Chapter; label: string; className?: string }) {
  return (
    <Link href={`/academia/articulos/${chapter.slug}`} className={`group flex flex-col gap-1 py-8 sm:pr-8 ${className}`}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-heading text-lg font-bold group-hover:text-sun-500">{chapter.title}</span>
    </Link>
  );
}
