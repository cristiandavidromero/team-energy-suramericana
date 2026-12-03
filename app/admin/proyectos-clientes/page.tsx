import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState, FormBox, PageHeader, Panel, Status } from "@/components/admin/page-parts";
import { CreateProject, DeleteClientProject } from "@/components/clients/organization-controls";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { managedPath } from "@/lib/portal/paths";
import { listManagedProjects } from "@/lib/server/managed-projects";
import { listAllClientProjects } from "@/lib/server/organizations";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Proyectos de clientes" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

const linkClass =
  "inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline";

export default async function ManagedProjectsPage() {
  const access = await requirePage();
  const admin = access.permissions.has("clientes.gestionar");
  if (!admin && !access.permissions.has("proyectos_privados.gestionar")) notFound();

  return (
    <>
      <PageHeader
        title="Proyectos de clientes"
        description="Información privada de cada proyecto y las personas del cliente que la ven. No aparece en el sitio público."
        action={
          admin && (
            <a href="#nuevo" className={buttonVariants({ size: "lg" })}>
              Crear proyecto
            </a>
          )
        }
      />
      {admin ? <AllProjects access={access} /> : <AssignedProjects access={access} />}
    </>
  );
}

type Access = Awaited<ReturnType<typeof requirePage>>;

/** Administradores: todos los proyectos, con sus usuarios, y el formulario para crear uno. */
async function AllProjects({ access }: { access: Access }) {
  const projects = await listAllClientProjects(access);
  return (
    <>
      <Panel id="lista" title={projects.length === 1 ? "1 proyecto" : `${projects.length} proyectos`}>
        {projects.length > 0 ? (
          <Table caption="Proyectos de clientes">
            <TableHeader>
              <TableRow>
                <TableHead>Proyecto</TableHead>
                <TableHead className="text-right">Usuarios del cliente</TableHead>
                <TableHead>Acceso</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="min-w-56">
                    <Link href={managedPath(project.id, project.assigned ? undefined : "acceso")} className={linkClass}>
                      {project.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right font-mono">{project.members}</TableCell>
                  <TableCell>
                    {project.suspended ? <Status tone="danger">Suspendido</Status> : <Status tone="ok">Activo</Status>}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center justify-end gap-3">
                      <Link href={managedPath(project.id, "acceso")} className={buttonVariants({ variant: "outline" })}>
                        Acceso del cliente
                      </Link>
                      <DeleteClientProject id={project.id} name={project.name} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía no hay proyectos. Cree el primero abajo.</EmptyState>
        )}
      </Panel>

      <Panel
        id="nuevo"
        title="Crear proyecto"
        description="Queda en la lista. Cuando quiera, dé acceso a las personas del cliente con el botón Acceso del cliente."
      >
        <FormBox className="max-w-xl">
          <CreateProject />
        </FormBox>
      </Panel>
    </>
  );
}

/** Gestores: solo los proyectos que tienen asignados. */
async function AssignedProjects({ access }: { access: Access }) {
  const projects = await listManagedProjects(access);
  return (
    <Panel id="lista" title={projects.length === 1 ? "1 proyecto" : `${projects.length} proyectos`}>
      {projects.length > 0 ? (
        <Table caption="Proyectos asignados">
          <TableHeader>
            <TableRow>
              <TableHead>Proyecto</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="min-w-56">
                  <Link href={managedPath(project.id)} className={linkClass}>
                    {project.name}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState>
          Todavía no tiene proyectos asignados. Un administrador puede asignárselos en la pestaña Acceso del cliente de
          cada proyecto.
        </EmptyState>
      )}
    </Panel>
  );
}
