import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { chapterCrumbs, ChapterView } from "@/components/academia/chapter-view";
import { PageHeader } from "@/components/primitives/page-header";
import { getChapters } from "@/lib/server/site-collections";
import { getRedirect, getSection } from "@/lib/server/site-content";

type Props = PageProps<"/academia/articulos/[slug]">;

// Cache Components exige al menos una ruta: si no hay artículos, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getChapters()).map((chapter) => ({ slug: chapter.slug }));
  return params.length > 0 ? params : [{ slug: "sin-articulos" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const chapter = (await getChapters()).find((item) => item.slug === slug);
  if (!chapter) return {};
  return {
    title: chapter.title,
    description: chapter.summary,
    alternates: { canonical: `/academia/articulos/${chapter.slug}` },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default async function ChapterPage({ params }: Props) {
  // No la quite: hace que la plantilla venza con los artículos (ver /proyectos/[slug]).
  await getChapters();

  return (
    <Suspense fallback={<PageHeader title="Cargando capítulo…" crumbs={chapterCrumbs} />}>
      <ChapterDetail params={params} />
    </Suspense>
  );
}

async function ChapterDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [chapters, { articulos }] = await Promise.all([getChapters(), getSection("pagina_academia")]);
  const index = chapters.findIndex((chapter) => chapter.slug === slug);
  if (index === -1) {
    const current = await getRedirect("articulo", slug);
    if (current) permanentRedirect(`/academia/articulos/${current}`);
    notFound();
  }
  return (
    <ChapterView
      chapter={chapters[index]}
      disclaimer={articulos.aviso}
      prev={chapters[index - 1]}
      next={chapters[index + 1]}
    />
  );
}
