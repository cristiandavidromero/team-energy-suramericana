import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ResultsView } from "@/components/results/results-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getResults } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/resultados", (await getSection("pagina_resultados")).buscadores);
}

export default async function ResultsPage() {
  const [results, content] = await Promise.all([getResults(), getSection("pagina_resultados")]);
  // Sin casos reales no hay página (con los archivos, en desarrollo se muestra el ejemplo).
  if (results.length === 0) notFound();
  return <ResultsView content={content} results={results} />;
}
