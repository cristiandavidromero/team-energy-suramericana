import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConfirmIdentity } from "@/components/admin/confirm-identity";
import { BackLink } from "@/components/cms/back-link";
import {
  AddMember,
  CreateClientProject,
  DeleteClientProject,
  DeleteOrganization,
  PaymentsAccess,
  ProjectManagers,
  RemoveMember,
  RenameClientProject,
  RenameOrganization,
  RevokeClientInvitation,
  SuspendOrganization,
} from "@/components/clients/organization-controls";
import { formatMoment } from "@/lib/format-moment";
import { clientsPath, managedPath } from "@/lib/portal/paths";
import { CONFIRMATION_MINUTES } from "@/lib/server/access";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getOrganization } from "@/lib/server/organizations";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Empresa" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ClientPage({ params }: PageProps<"/admin/clientes/[id]">) {
  const access = await requirePage("clientes.gestionar");
  const { id } = await params;
  const item = await getOrganization(access, id).catch(undefinedIfMissing);
  if (!item) notFound();
  const { members, invitations, projects, managers } = item;
  const canEdit = access.confirmed;

  return (
    <>
      <BackLink href={clientsPath()}>Volver a clientes</BackLink>
      <h1 className="mt-2 text-headline break-words">{item.name}</h1>
      {canEdit && <RenameOrganization id={item.id} name={item.name} />}

      {item.suspended && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          El acceso de esta empresa está suspendido: sus usuarios no ven estos proyectos.
        </p>
      )}
      {!canEdit && <ConfirmIdentity minutes={CONFIRMATION_MINUTES} />}

      <section aria-labelledby="proyectos" className="mt-14 max-w-4xl">
        <h2 id="proyectos" className="text-title">
          Proyectos
        </h2>
        {projects.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {projects.map((project) => (
              <li key={project.id} className="py-6">
                <p className="font-medium break-words">{project.name}</p>
                {project.visible ? (
                  <p className="text-sm text-muted-foreground">Visible para los usuarios de la empresa</p>
                ) : (
                  <p role="note" className="mt-2 rounded-md bg-sun-500/10 p-4 text-sm leading-relaxed">
                    Oculto: los usuarios de la empresa todavía no lo ven, aunque tengan acceso. Un gestor asignado debe
                    abrirlo en Proyectos de clientes y pulsar «Mostrar al cliente».
                    {project.managerIds.includes(access.userId) && (
                      <>
                        {" "}
                        <Link
                          href={managedPath(project.id)}
                          className="underline underline-offset-4 hover:text-sun-300"
                        >
                          Abrir el proyecto
                        </Link>
                      </>
                    )}
                  </p>
                )}
                {canEdit && <RenameClientProject id={project.id} name={project.name} />}
                <h3 className="mt-5 text-sm font-medium">Gestores</h3>
                {canEdit ? (
                  <ProjectManagers project={project} managers={managers} />
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {managers
                      .filter((person) => project.managerIds.includes(person.id))
                      .map((person) => person.name)
                      .join(", ") || "Sin asignar"}
                  </p>
                )}
                {access.permissions.has("clientes.gestionar") && (
                  <div className="mt-5">
                    <DeleteClientProject id={project.id} name={project.name} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5">Todavía no hay proyectos.</p>
        )}
        {canEdit && <CreateClientProject organizationId={item.id} />}
      </section>

      <section aria-labelledby="usuarios" className="mt-16 max-w-4xl">
        <h2 id="usuarios" className="text-title">
          Usuarios de la empresa
        </h2>
        {members.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium">{member.name}</p>
                  <p className="text-sm break-all text-muted-foreground">{member.email}</p>
                  <p className="mt-1 text-sm">{member.canSeePayments ? "Puede ver los pagos" : "No ve los pagos"}</p>
                  {member.blocked && <p className="mt-1 text-sm text-sun-300">Cuenta bloqueada</p>}
                </div>
                {canEdit && (
                  <div className="flex flex-wrap gap-3">
                    <PaymentsAccess organizationId={item.id} member={member} />
                    <RemoveMember organizationId={item.id} member={member} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5">Nadie de esta empresa tiene acceso todavía.</p>
        )}
      </section>

      {invitations.length > 0 && (
        <section aria-labelledby="invitaciones" className="mt-16 max-w-4xl">
          <h2 id="invitaciones" className="text-title">
            Invitaciones pendientes
          </h2>
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium">{invitation.name}</p>
                  <p className="text-sm break-all text-muted-foreground">{invitation.email}</p>
                  <p className="text-sm text-muted-foreground">Vence: {formatMoment(invitation.expiresAt)}</p>
                </div>
                {canEdit && <RevokeClientInvitation organizationId={item.id} invitation={invitation} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {canEdit && (
        <>
          <section aria-labelledby="agregar" className="mt-16">
            <h2 id="agregar" className="text-title">
              Dar acceso a una persona
            </h2>
            <AddMember organizationId={item.id} />
          </section>
          <section aria-labelledby="acceso" className="mt-16 max-w-3xl">
            <h2 id="acceso" className="mb-5 text-title">
              Acceso de la empresa
            </h2>
            <SuspendOrganization organization={item} />
          </section>
          <section aria-labelledby="eliminar" className="mt-16 max-w-3xl">
            <h2 id="eliminar" className="mb-5 text-title">
              Eliminar la empresa
            </h2>
            <DeleteOrganization id={item.id} name={item.name} projects={projects.length} />
          </section>
        </>
      )}
    </>
  );
}
