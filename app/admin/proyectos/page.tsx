import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/admin/page-parts";
import { CmsNotice } from "@/components/cms/cms-notice";
import { EntryList } from "@/components/cms/entry-list";
import { buttonVariants } from "@/components/ui/button";
import { projectStatuses } from "@/lib/cms/project-data";
import { formatPower, kindLabel, statusLabel } from "@/lib/projects";
import { listEntries } from "@/lib/server/content";
import { getProjectReport } from "@/lib/server/project-admin";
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
      <PageHeader
        title="Proyectos"
        description="Los proyectos que se muestran al público en el sitio web."
        action={
          access.permissions.has("contenido.editar") && (
            <Link href="/admin/proyectos/nuevo" className={buttonVariants({ size: "lg" })}>
              Nuevo proyecto
            </Link>
          )
        }
      />

      <CmsNotice />

      <EntryList
        type="proyecto"
        entries={entries}
        canPublish={canPublish}
        canDelete={access.permissions.has("contenido.eliminar")}
      />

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
