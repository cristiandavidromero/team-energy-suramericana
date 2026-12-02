import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { newsCrumbs, NewsView } from "@/components/news/news-view";
import { PageHeader } from "@/components/primitives/page-header";
import { getNews, type News } from "@/lib/server/site-collections";
import { getRedirect } from "@/lib/server/site-content";

type Props = PageProps<"/noticias/[slug]">;

// Cache Components exige al menos una ruta: si no hay noticias, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getNews()).map(({ slug }) => ({ slug }));
  return params.length > 0 ? params : [{ slug: "sin-noticias" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = (await getNews()).find((news) => news.slug === slug);
  if (!item) return {};
  const { titulo, resumen, foto } = item.data;
  return {
    title: titulo,
    description: resumen,
    alternates: { canonical: `/noticias/${slug}` },
    ...(foto ? { openGraph: { images: [{ url: foto.src, alt: foto.alt }] } } : {}),
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default async function NewsItemPage({ params }: Props) {
  // Todos los datos se leen aquí, antes de conocer la dirección (ver /proyectos/[slug]).
  const news = await getNews();

  return (
    <Suspense fallback={<PageHeader title="Cargando noticia…" crumbs={newsCrumbs} />}>
      <NewsDetail params={params} news={news} />
    </Suspense>
  );
}

async function NewsDetail({ params, news }: Pick<Props, "params"> & { news: News[] }) {
  const { slug } = await params;
  const item = news.find((entry) => entry.slug === slug);
  if (!item) {
    const current = await getRedirect("noticia", slug);
    if (current) permanentRedirect(`/noticias/${current}`);
    notFound();
  }
  return <NewsView data={item.data} />;
}
