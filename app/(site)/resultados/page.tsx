import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MarkdownBody } from "@/components/content/markdown-body";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { BillsTable } from "@/components/results/bills-table";
import { ExampleNotice } from "@/components/content/example-notice";
import { ResultMetrics } from "@/components/results/result-metrics";
import { resultsPage } from "@/content/results";
import { formatReviewed } from "@/lib/content-files";
import { getResults, type Result } from "@/lib/results";
import { getProject } from "@/lib/server/public-projects";

export const metadata: Metadata = {
  alternates: { canonical: "/resultados" },
  title: resultsPage.title,
  description: resultsPage.description,
};

export default function ResultsPage() {
  const results = getResults();
  // Sin casos reales no hay página (en desarrollo se muestra el ejemplo).
  if (results.length === 0) notFound();

  const { method } = resultsPage;

  return (
    <>
      <PageHeader
        title={resultsPage.title}
        lead={resultsPage.lead}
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
            {method.title}
          </h2>
          <div className="lg:col-span-6 lg:col-start-7">
            <ul className="divide-y divide-border border-y border-border">
              {method.points.map((point) => (
                <li key={point} className="py-5 leading-relaxed">
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-6 leading-relaxed text-muted-foreground">{resultsPage.caveat}</p>
          </div>
        </div>
      </Section>
    </>
  );
}

async function ResultCase({ result }: { result: Result }) {
  const project = result.proyecto ? await getProject(result.proyecto) : undefined;
  const pairs = result.comparaciones.length;

  return (
    <article id={result.slug} aria-labelledby={`${result.slug}-title`} className="scroll-mt-28">
      {result.example && <ExampleNotice>{resultsPage.example}</ExampleNotice>}

      <header className="mb-8">
        <h2 id={`${result.slug}-title`} className="text-headline">
          {result.titulo}
        </h2>
        <p className="mt-4 text-lead text-muted-foreground">
          El sistema opera desde el{" "}
          <time dateTime={result.inicio_operacion}>{formatReviewed(result.inicio_operacion)}</time>.{" "}
          {pairs === 1
            ? "Comparamos una factura de antes con una de después."
            : `Comparamos ${pairs} facturas de antes con ${pairs} de después.`}
        </p>
        {project && (
          <p className="mt-3">
            <Link
              href={`/proyectos/${project.slug}`}
              className="font-medium text-sun-300 underline underline-offset-4 hover:text-sun-500"
            >
              Ver la ficha del proyecto
            </Link>
          </p>
        )}
      </header>

      <ResultMetrics result={result} />

      <h3 className="mt-14 mb-5 text-title">Facturas comparadas</h3>
      <BillsTable result={result} />

      {result.soportes.length > 0 && (
        <>
          <h3 className="mt-14 mb-5 text-title">Imágenes de las facturas</h3>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.soportes.map((image) => (
              <li key={image.archivo}>
                <a href={image.archivo} target="_blank" rel="noopener noreferrer" className="block">
                  <span className="relative block aspect-[3/4] overflow-hidden rounded-md border border-border bg-card">
                    <Image
                      src={image.archivo}
                      alt={image.descripcion}
                      fill
                      sizes="(min-width: 1024px) 31vw, (min-width: 640px) 50vw, 100vw"
                      className="object-contain"
                    />
                  </span>
                  <span className="mt-3 block text-sm text-muted-foreground underline underline-offset-4">
                    Ampliar imagen
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      {result.body && (
        <div className="mt-14 max-w-[46rem]">
          <h3 className="mb-5 text-title">Qué tener en cuenta</h3>
          <MarkdownBody markdown={result.body} />
        </div>
      )}

      <p className="mt-10 text-sm text-muted-foreground">
        Datos revisados el <time dateTime={result.revisado}>{formatReviewed(result.revisado)}</time>.
      </p>
    </article>
  );
}
