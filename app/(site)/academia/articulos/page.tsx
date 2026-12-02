import type { Metadata } from "next";

import { ArticlesView } from "@/components/academia/articles-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getChapters } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/academia/articulos", (await getSection("pagina_academia")).articulos.buscadores);
}

export default async function ArticlesPage() {
  const [chapters, { articulos }] = await Promise.all([getChapters(), getSection("pagina_academia")]);
  return <ArticlesView content={articulos} chapters={chapters} />;
}
