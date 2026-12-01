import Image from "next/image";
import Link from "next/link";

import { ExampleNotice, exampleText } from "@/components/content/example-notice";
import { MarkdownBody } from "@/components/content/markdown-body";
import { ReviewedDate } from "@/components/content/reviewed-date";
import type { Result } from "@/lib/results";
import { getProject } from "@/lib/server/public-projects";

import { BillsTable } from "./bills-table";
import { ResultMetrics } from "./result-metrics";

/** Una comparación de facturas. La usan el sitio y la vista previa del CMS. */
export async function ResultCase({ result }: { result: Result }) {
  const project = result.proyecto ? await getProject(result.proyecto) : undefined;
  const pairs = result.comparaciones.length;

  return (
    <article id={result.slug} aria-labelledby={`${result.slug}-title`} className="scroll-mt-28">
      {result.example && <ExampleNotice>{exampleText.resultado}</ExampleNotice>}

      <header className="mb-8">
        <h2 id={`${result.slug}-title`} className="text-headline">
          {result.titulo}
        </h2>
        <p className="mt-4 text-lead text-muted-foreground">
          El sistema opera desde el{" "}
          <ReviewedDate date={result.inicio_operacion} />.{" "}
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
        Datos revisados el <ReviewedDate date={result.revisado} />.
      </p>
    </article>
  );
}
