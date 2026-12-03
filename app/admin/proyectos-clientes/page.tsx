import type { Metadata } from "next";
import Link from "next/link";

import { DeleteClientProject } from "@/components/clients/organization-controls";
import { managedPath } from "@/lib/portal/paths";
import { listManagedProjects } from "@/lib/server/managed-projects";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Proyectos de clientes" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ManagedProjectsPage() {
  const access = await requirePage("proyectos_privados.gestionar");
  const projects = await listManagedProjects(access);
  const canDelete = access.permissions.has("clientes.gestionar");

  return (
    <>
      <h1 className="text-headline">Proyectos de clientes</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Estos son los proyectos que tiene asignados. Su información es privada y
        no aparece en el sitio público.
      </p>
      {projects.length > 0 ? (
        <ul className="mt-12 max-w-4xl divide-y divide-border border-y border-border">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <Link
                  href={managedPath(project.id)}
                  className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300"
                >
                  {project.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {project.organization}.{" "}
                  {project.visible ? "Visible para el cliente" : "Oculto"}
                </p>
              </div>
              {canDelete && (
                <DeleteClientProject id={project.id} name={project.name} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-12 max-w-2xl">
          Todavía no tiene proyectos asignados. Un administrador puede
          asignárselos desde la sección Clientes.
        </p>
      )}
    </>
  );
}
