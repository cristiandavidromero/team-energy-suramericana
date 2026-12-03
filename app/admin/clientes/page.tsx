import type { Metadata } from "next";
import Link from "next/link";

import { CreateProject } from "@/components/clients/organization-controls";
import { clientsPath } from "@/lib/portal/paths";
import { listOrganizations } from "@/lib/server/organizations";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Clientes" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

const count = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;

export default async function ClientsPage() {
  const access = await requirePage("clientes.gestionar");
  const organizations = await listOrganizations(access);

  return (
    <>
      <h1 className="text-headline">Clientes</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Aquí se crean los proyectos de los clientes y se da acceso a cada cliente. La información de cada proyecto
        solo la ven sus gestores y su cliente.
      </p>

      {organizations.length > 0 ? (
        <ul className="mt-12 max-w-4xl divide-y divide-border border-y border-border">
          {organizations.map((item) => (
            <li key={item.id} className="py-4">
              <Link
                href={clientsPath(item.id)}
                className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300"
              >
                {item.name}
              </Link>
              <p className="text-sm text-muted-foreground">
                {count(item.projects, "proyecto", "proyectos")}, {count(item.members, "usuario", "usuarios")}
                {item.suspendedAt && <span className="text-sun-300">. Acceso suspendido</span>}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-12">Todavía no hay proyectos.</p>
      )}

      <section aria-labelledby="nuevo" className="mt-14">
        <h2 id="nuevo" className="text-title">
          Crear proyecto
        </h2>
        <CreateProject />
      </section>
    </>
  );
}
