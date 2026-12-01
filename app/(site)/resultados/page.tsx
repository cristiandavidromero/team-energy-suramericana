import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { ResultCase } from "@/components/results/result-case";
import { pageMetadata } from "@/lib/page-metadata";
import { getResults } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/resultados", (await getSection("pagina_resultados")).buscadores);
}

export default async function ResultsPage() {
  const [results, content] = await Promise.all([getResults(), getSection("pagina_resultados")]);
  // Sin casos reales no hay página (en desarrollo se muestra el ejemplo).
  if (results.length === 0) notFound();

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Resultados" }]}
      />

      <Section aria-label="Casos">
        <div className="flex flex-col gap-24">
          {results.map((result) => (
            <ResultCase key={result.slug} result={result} />
          ))}
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="metodo">
        <div className="grid gap-10 lg:grid-cols-12">
          <h2 id="metodo" className="text-headline lg:col-span-5">
            {content.metodo.titulo}
          </h2>
          <div className="lg:col-span-6 lg:col-start-7">
            <ul className="divide-y divide-border border-y border-border">
              {content.metodo.puntos.map((point, i) => (
                <li key={i} className="py-5 leading-relaxed">
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-6 leading-relaxed text-muted-foreground">{content.aviso}</p>
          </div>
        </div>
      </Section>
    </>
  );
}
