import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ManagedHeader } from "@/components/clients/managed-nav";
import { DeleteClientProject } from "@/components/clients/organization-controls";
import { ProjectEditor } from "@/components/clients/project-editor";
import { kindSlug, managedPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getManagedProject } from "@/lib/server/managed-projects";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Proyecto de cliente" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ManagedProjectPage({ params }: PageProps<"/admin/proyectos-clientes/[id]">) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id } = await params;
  const project = await getManagedProject(access, id).catch(undefinedIfMissing);
  if (!project) notFound();

  return (
    <>
      <ManagedHeader project={project} title="Datos del proyecto" />
      <dl className="mt-10 grid max-w-3xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Cliente</dt>
        <dd className="font-medium break-words">{project.organization}</dd>
        <dt className="text-muted-foreground">Avance</dt>
        <dd className="font-medium">
          {project.progress === undefined ? "Falta definir los pesos de las etapas" : `${project.progress} %`}
          {!project.scheduleVisible && " (oculto para el cliente)"}
        </dd>
        {project.records.map(({ kind, total, visible }) => (
          <div key={kind} className="contents">
            <dt className="text-muted-foreground">
              <Link href={managedPath(id, kindSlug[kind])} className="underline underline-offset-4 hover:text-sun-300">
                {recordTypes[kind].plural}
              </Link>
            </dt>
            <dd className="font-medium">
              {total}
              {total > 0 && ` (${visible} ${visible === 1 ? "marcado" : "marcados"} como visible${visible === 1 ? "" : "s"})`}
            </dd>
          </div>
        ))}
      </dl>
      <ProjectEditor key={project.id} project={project} />
      {access.permissions.has("clientes.gestionar") && (
        <section aria-labelledby="eliminar" className="mt-16 max-w-3xl">
          <h2 id="eliminar" className="mb-5 text-title">
            Eliminar el proyecto
          </h2>
          <DeleteClientProject id={project.id} name={project.name} afterDelete={managedPath()} />
        </section>
      )}
    </>
  );
}
