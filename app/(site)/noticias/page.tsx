import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewsList } from "@/components/news/news-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getNews } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/noticias", (await getSection("pagina_noticias")).buscadores);
}

export default async function NewsPage() {
  const [news, content] = await Promise.all([getNews(), getSection("pagina_noticias")]);
  // Sin noticias publicadas no hay página.
  if (news.length === 0) notFound();
  return <NewsList content={content} news={news} />;
}
