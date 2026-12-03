import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DetailList } from "@/components/admin/page-parts";
import { ManagedHeader } from "@/components/clients/managed-nav";
import { DeleteClientProject } from "@/components/clients/organization-controls";
import { ProjectEditor } from "@/components/clients/project-editor";
import { kindSlug, managedPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
      <DetailList
        items={[
          { label: "Cliente", value: project.organization },
          {
            label: "Avance",
            value:
              project.progress === undefined
                ? "Falta definir los pesos de las etapas"
                : `${project.progress} %${project.scheduleVisible ? "" : " (oculto para el cliente)"}`,
          },
        ]}
      />

      <Table caption="Registros del proyecto">
        <TableHeader>
          <TableRow>
            <TableHead>Sección</TableHead>
            <TableHead className="text-right">Registros</TableHead>
            <TableHead className="text-right">Visibles para el cliente</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {project.records.map(({ kind, total, visible }) => (
            <TableRow key={kind}>
              <TableCell>
                <Link
                  href={managedPath(id, kindSlug[kind])}
                  className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:text-sun-300 hover:underline"
                >
                  {recordTypes[kind].plural}
                </Link>
              </TableCell>
              <TableCell className="text-right font-mono">{total}</TableCell>
              <TableCell className="text-right font-mono">{visible}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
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
