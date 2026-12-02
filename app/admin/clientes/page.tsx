import type { Metadata } from "next";
import Link from "next/link";

import { ConfirmIdentity } from "@/components/admin/confirm-identity";
import { CreateOrganization } from "@/components/clients/organization-controls";
import { clientsPath } from "@/lib/portal/paths";
import { CONFIRMATION_MINUTES } from "@/lib/server/access";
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
        Aquí se crean las empresas, sus usuarios y sus proyectos. La información de cada proyecto solo la ven sus
        gestores y su cliente.
      </p>

      {!access.confirmed && <ConfirmIdentity minutes={CONFIRMATION_MINUTES} />}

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
        <p className="mt-12">Todavía no hay empresas.</p>
      )}

      {access.confirmed && (
        <section aria-labelledby="nueva" className="mt-14">
          <h2 id="nueva" className="text-title">
            Nueva empresa
          </h2>
          <CreateOrganization />
        </section>
      )}
    </>
  );
}
