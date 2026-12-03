import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DetailList, Status } from "@/components/admin/page-parts";
import { ManagedHeader } from "@/components/clients/managed-nav";
import { NewSource, ShowSource, TemplateButton, UploadReadings } from "@/components/monitoring/source-controls";
import { formatMoment } from "@/lib/format-moment";
import { formatDay } from "@/lib/portal/format-day";
import { undefinedIfMissing } from "@/lib/server/errors";
import { listSources } from "@/lib/server/monitoring";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Generación" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function GenerationAdminPage({ params }: PageProps<"/admin/proyectos-clientes/[id]/generacion">) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id } = await params;
  const data = await listSources(access, id).catch(undefinedIfMissing);
  if (!data) notFound();

  return (
    <>
      <ManagedHeader project={data.project} title="Generación" section="generacion" />
      <p className="mt-8 max-w-2xl text-muted-foreground">
        Por ahora, la generación se carga con archivos CSV exportados de la plataforma del fabricante. La conexión automática
        llegará con el proyecto piloto. Un día sin lectura se muestra al cliente como «Sin datos», nunca como 0.
      </p>
      <div className="mt-6">
        <TemplateButton />
      </div>

      {data.sources.map((source) => (
        <section
          key={source.id}
          aria-labelledby={`fuente-${source.id}`}
          className="mt-12 max-w-4xl rounded-lg border border-border bg-card p-5 sm:p-7"
        >
          <h2 id={`fuente-${source.id}`} className="text-title break-words">
            {source.name}
          </h2>
          <DetailList
            live
            className="mt-5 bg-transparent"
            items={[
              { label: "Equipo", value: source.provider || "No lo indicó" },
              {
                label: "Lecturas",
                value:
                  source.readings.count === 0
                    ? "Todavía no hay"
                    : `${source.readings.count} días, del ${formatDay(source.readings.first!)} al ${formatDay(source.readings.last!)}`,
              },
              {
                label: "El cliente",
                value: source.visible ? <Status tone="ok">La ve</Status> : <Status tone="off">No la ve</Status>,
              },
            ]}
          />
          <div className="mt-6">
            <ShowSource projectId={data.project.id} source={source} />
          </div>
          <UploadReadings projectId={data.project.id} sourceId={source.id} name={source.name} />

          {source.imports.length > 0 && (
            <details className="mt-8">
              <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
                Ver las últimas cargas ({source.imports.length})
              </summary>
              <ol className="mt-3 divide-y divide-border border-y border-border">
                {source.imports.map((item) => (
                  <li key={item.id} className="py-4 text-sm">
                    <p className="font-medium break-words">
                      {item.fileName}
                      {item.replace && " (con reemplazo)"}
                    </p>
                    <p className="text-muted-foreground">
                      {formatMoment(item.createdAt)}, {item.author}. {item.inserted} nuevos, {item.unchanged} sin cambios,{" "}
                      {item.replaced} reemplazados, {item.conflicts} con otro valor, {item.rejected} rechazados.
                    </p>
                    {item.problems.length > 0 && (
                      <ul className="mt-2 list-disc pl-5">
                        {item.problems.slice(0, 10).map((problem) => (
                          <li key={`${problem.line}-${problem.message}`}>
                            Fila {problem.line}: {problem.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      ))}

      <section aria-labelledby="nueva" className="mt-12 max-w-4xl rounded-lg border border-border bg-card p-5 sm:p-7">
        <h2 id="nueva" className="text-title">
          Agregar una fuente
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Una fuente por inversor o por planta, según como la muestre el fabricante.</p>
        <NewSource projectId={data.project.id} />
      </section>
    </>
  );
}
