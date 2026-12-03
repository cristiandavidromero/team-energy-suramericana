import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState, PageHeader, Panel } from "@/components/admin/page-parts";
import { DeleteClientProject } from "@/components/clients/organization-controls";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
      <PageHeader
        title="Proyectos de clientes"
        description="Los proyectos que tiene asignados. Su información es privada y no aparece en el sitio público."
      />
      <Panel id="lista" title={projects.length === 1 ? "1 proyecto" : `${projects.length} proyectos`}>
        {projects.length > 0 ? (
          <Table caption="Proyectos asignados">
            <TableHeader>
              <TableRow>
                <TableHead>Proyecto</TableHead>
                <TableHead>Cliente</TableHead>
                {canDelete && (
                  <TableHead className="text-right">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="min-w-56">
                    <Link
                      href={managedPath(project.id)}
                      className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline"
                    >
                      {project.name}
                    </Link>
                  </TableCell>
                  <TableCell className="min-w-40 text-muted-foreground">{project.organization}</TableCell>
                  {canDelete && (
                    <TableCell className="text-right">
                      <DeleteClientProject id={project.id} name={project.name} />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>
            Todavía no tiene proyectos asignados. Un administrador puede asignárselos desde la sección Clientes.
          </EmptyState>
        )}
      </Panel>
    </>
  );
}
