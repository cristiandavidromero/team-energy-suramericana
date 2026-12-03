import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState, PageHeader, Panel, Status } from "@/components/admin/page-parts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPesos } from "@/lib/portal/payments";
import { listPaymentProjects } from "@/lib/server/payments";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Pagos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PaymentsPage() {
  const access = await requirePage("pagos.gestionar");
  const projects = await listPaymentProjects(access);

  return (
    <>
      <PageHeader
        title="Pagos"
        description="Registre los valores acordados, los ajustes y los pagos confirmados en la contabilidad. El portal no recibe pagos."
      />
      <Panel id="proyectos" title="Proyectos de clientes">
        {projects.length > 0 ? (
          <Table caption="Pagos por proyecto">
            <TableHeader>
              <TableRow>
                <TableHead>Proyecto</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>El cliente los ve</TableHead>
                <TableHead className="text-right">Movimientos</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="min-w-56">
                    <Link href={`/admin/pagos/${project.id}`} className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline">
                      {project.name}
                    </Link>
                  </TableCell>
                  <TableCell className="min-w-40 text-muted-foreground">{project.organization}</TableCell>
                  <TableCell>
                    {project.visible ? <Status tone="ok">Sí</Status> : <Status tone="off">No</Status>}
                  </TableCell>
                  <TableCell className="text-right font-mono">{project.movements}</TableCell>
                  <TableCell className="text-right font-mono whitespace-nowrap">
                    {project.movements === 0 ? "—" : formatPesos(project.totals.balance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía no hay proyectos de clientes. Se crean en la sección Clientes.</EmptyState>
        )}
      </Panel>
    </>
  );
}
