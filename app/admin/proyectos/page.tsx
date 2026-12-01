import type { Metadata } from "next";
import Link from "next/link";

import { MoveButtons } from "@/components/cms/move-buttons";
import { buttonVariants } from "@/components/ui/button";
import { draftLabel, visibilityLabel } from "@/lib/cms/entry-labels";
import { projectStatuses } from "@/lib/cms/project-data";
import { formatPower, kindLabel, statusLabel } from "@/lib/projects";
import { listEntries } from "@/lib/server/content";
import { getProjectReport } from "@/lib/server/project-admin";
import { usesProjectCms } from "@/lib/server/public-projects";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Proyectos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ProjectsAdminPage() {
  const access = await requirePage("contenido.ver");
  const [entries, report] = await Promise.all([listEntries(access, "proyecto"), getProjectReport(access)]);
  const canPublish = access.permissions.has("contenido.publicar");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <h1 className="text-headline">Proyectos</h1>
        {access.permissions.has("contenido.editar") && (
          <Link href="/admin/proyectos/nuevo" className={buttonVariants({ size: "lg" })}>
            Nuevo proyecto
          </Link>
        )}
      </div>

      {!usesProjectCms() && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          El sitio todavía no usa este panel: lo que publique aquí no se verá hasta activarlo.
        </p>
      )}

      {entries.length > 0 ? (
        <>
          {canPublish && (
            <p className="mt-8 max-w-2xl text-muted-foreground">
              El sitio usa este mismo orden. Al subir o bajar un proyecto, el cambio se publica de inmediato.
            </p>
          )}
          <ol className="mt-8 max-w-4xl divide-y divide-border border-y border-border">
            {entries.map((entry, index) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <Link
                    href={`/admin/proyectos/${entry.id}`}
                    className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300"
                  >
                    {entry.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {visibilityLabel[entry.visibility]}
                    {entry.draft !== "sin_cambios" && (
                      <span className="text-sun-300">. {draftLabel[entry.draft]}</span>
                    )}
                  </p>
                </div>
                {canPublish && (
                  <MoveButtons
                    id={entry.id}
                    title={entry.title}
                    first={index === 0}
                    last={index === entries.length - 1}
                  />
                )}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="mt-10">Todavía no hay proyectos.</p>
      )}

      <Indicators {...report} />
    </>
  );
}

function Indicators({ indicators, completed }: Awaited<ReturnType<typeof getProjectReport>>) {
  const { kW, kWp } = indicators.completedPower;
  const total = [
    { power: kW, powerUnit: "kW" as const },
    { power: kWp, powerUnit: "kWp" as const },
  ].map((item) => formatPower(item));

  return (
    <section aria-labelledby="indicadores" className="mt-16 max-w-4xl">
      <h2 id="indicadores" className="text-title">
        Indicadores
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Se calculan solos con los proyectos visibles en el sitio. Los borradores y los proyectos ocultos no
        cuentan.
      </p>
      <dl className="mt-6 grid gap-x-8 gap-y-3 border-y border-border py-5 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Proyectos visibles</dt>
        <dd className="font-mono">{indicators.total}</dd>
        {projectStatuses.map((status) => (
          <div key={status} className="contents">
            <dt className="text-muted-foreground">{statusLabel[status]}</dt>
            <dd className="font-mono">{indicators.byStatus[status]}</dd>
          </div>
        ))}
        <dt className="text-muted-foreground">Potencia de los culminados</dt>
        <dd className="font-mono">
          {total.map((item) => (
            <span key={item.unit} className="block">
              {item.value} {item.unit}
            </span>
          ))}
        </dd>
      </dl>
      <p role="note" className="mt-6 rounded-md bg-sun-500/10 p-5 leading-relaxed">
        <strong>Estas sumas de potencia no se muestran al público.</strong> Los kW y los kWp no se suman entre
        sí. &ldquo;Culminado&rdquo; también puede ser un diseño terminado, no una planta construida: revise el
        alcance de cada proyecto antes de usar una suma.
      </p>

      {completed.length > 0 && (
        <details className="mt-5">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            Ver los proyectos que suman potencia
          </summary>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {completed.map((project) => {
              const power = formatPower(project);
              return (
                <li key={project.slug} className="grid gap-1 py-4 sm:grid-cols-[1fr_auto] sm:gap-x-6">
                  <p className="font-medium">{project.name}</p>
                  <p className="font-mono">
                    {power.value} {power.unit}
                  </p>
                  <p className="text-sm text-muted-foreground sm:col-span-2">
                    {project.kinds.map((kind) => kindLabel[kind]).join(", ") || "Sin tipo"}. {project.scope}
                  </p>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}
