import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState, FormBox, PageHeader, Panel, Status } from "@/components/admin/page-parts";
import { CreateProject } from "@/components/clients/organization-controls";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { clientsPath } from "@/lib/portal/paths";
import { listOrganizations } from "@/lib/server/organizations";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Clientes" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ClientsPage() {
  const access = await requirePage("clientes.gestionar");
  const organizations = await listOrganizations(access);

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Proyectos de cada cliente y las personas que pueden verlos. La información de un proyecto solo la ven sus gestores y su cliente."
        action={
          <a href="#nuevo" className={buttonVariants({ size: "lg" })}>
            Crear proyecto
          </a>
        }
      />

      <Panel id="lista" title="Todos los clientes">
        {organizations.length > 0 ? (
          <Table caption="Clientes">
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Proyectos</TableHead>
                <TableHead className="text-right">Usuarios</TableHead>
                <TableHead>Acceso</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="min-w-56">
                    <Link
                      href={clientsPath(item.id)}
                      className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline"
                    >
                      {item.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right font-mono">{item.projects}</TableCell>
                  <TableCell className="text-right font-mono">{item.members}</TableCell>
                  <TableCell>
                    {item.suspendedAt ? <Status tone="danger">Suspendido</Status> : <Status tone="ok">Activo</Status>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía no hay clientes. Cree el primer proyecto abajo.</EmptyState>
        )}
      </Panel>

      <Panel
        id="nuevo"
        title="Crear proyecto"
        description="Escriba el nombre del proyecto y, si quiere, el del cliente. Al crearlo se abre su ficha."
      >
        <FormBox className="max-w-xl">
          <CreateProject />
        </FormBox>
      </Panel>
    </>
  );
}
