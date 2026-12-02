import type { Metadata } from "next";
import Link from "next/link";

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
      <h1 className="text-headline">Pagos</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Registre los valores acordados, los ajustes y los pagos confirmados en la contabilidad. El portal no recibe pagos.
      </p>
      {projects.length > 0 ? (
        <ul className="mt-12 max-w-4xl divide-y divide-border border-y border-border">
          {projects.map((project) => (
            <li key={project.id} className="grid gap-1 py-4 sm:grid-cols-[1fr_auto] sm:gap-x-6">
              <div className="min-w-0">
                <Link href={`/admin/pagos/${project.id}`} className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300">
                  {project.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {project.organization}. {project.visible ? "Visibles para el cliente" : "Ocultos"}
                </p>
              </div>
              <p className="font-mono sm:text-right">
                {project.movements === 0 ? "Sin movimientos" : `Saldo: ${formatPesos(project.totals.balance)}`}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-12">Todavía no hay proyectos de clientes.</p>
      )}
    </>
  );
}
