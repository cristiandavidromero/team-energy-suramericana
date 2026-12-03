import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ExpandableRow } from "@/components/admin/expandable-row";
import { EmptyState, Figures, FormBox, PageHeader, Panel, Status, Tag } from "@/components/admin/page-parts";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoment } from "@/lib/format-moment";
import { clientsPath, managedPath } from "@/lib/portal/paths";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getOrganization } from "@/lib/server/organizations";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Cliente" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ClientPage({ params }: PageProps<"/admin/clientes/[id]">) {
  const access = await requirePage("clientes.gestionar");
  const { id } = await params;
  const item = await getOrganization(access, id).catch(undefinedIfMissing);
  if (!item) notFound();
  const { members, invitations, projects, managers } = item;
  const names = new Map(managers.map((person) => [person.id, person.name]));

  return (
    <>
      <PageHeader title={item.name} description="Proyectos de este cliente y las personas que pueden verlos.">
        <BackLink href={clientsPath()}>Volver a clientes</BackLink>
      </PageHeader>
      <RenameOrganization id={item.id} name={item.name} />

      {item.suspended && (
        <p role="note" className="mt-6 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          El acceso de este cliente está suspendido: sus usuarios no ven estos proyectos.
        </p>
      )}

      <Figures
        items={[
          { label: "Proyectos", value: projects.length },
          { label: "Usuarios", value: members.length },
          { label: "Invitaciones pendientes", value: invitations.length },
        ]}
      />

      <Panel id="proyectos" title="Proyectos">
        {projects.length > 0 ? (
          <Table caption="Proyectos del cliente">
            <TableHeader>
              <TableRow>
                <TableHead>Proyecto</TableHead>
                <TableHead>Gestores</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <ExpandableRow
                  key={project.id}
                  columns={3}
                  label="Opciones"
                  subject={project.name}
                  cells={
                    <>
                      <TableCell className="min-w-56">
                        {project.managerIds.includes(access.userId) ? (
                          <Link
                            href={managedPath(project.id)}
                            className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline"
                          >
                            {project.name}
                          </Link>
                        ) : (
                          <span className="font-medium break-words">{project.name}</span>
                        )}
                      </TableCell>
                      <TableCell className="min-w-48">
                        <div className="flex flex-wrap gap-1.5">
                          {project.managerIds.length > 0 ? (
                            project.managerIds.map((managerId) => (
                              <Tag key={managerId}>{names.get(managerId) ?? "Persona"}</Tag>
                            ))
                          ) : (
                            <Status tone="attention">Sin gestor</Status>
                          )}
                        </div>
                      </TableCell>
                    </>
                  }
                >
                  <div className="grid gap-8 lg:grid-cols-2">
                    <div>
                      <h3 className="font-medium">Gestores</h3>
                      <ProjectManagers project={project} managers={managers} permanentId={item.permanentManagerId} />
                    </div>
                    <div className="flex flex-col items-start gap-4">
                      <RenameClientProject id={project.id} name={project.name} />
                      <DeleteClientProject id={project.id} name={project.name} />
                    </div>
                  </div>
                </ExpandableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Este cliente todavía no tiene proyectos. Cree uno abajo.</EmptyState>
        )}
        <FormBox className="max-w-xl">
          <CreateClientProject organizationId={item.id} />
        </FormBox>
      </Panel>

      <Panel id="usuarios" title="Usuarios del cliente" description="Ven todos los proyectos de este cliente.">
        {members.length > 0 ? (
          <Table caption="Usuarios del cliente">
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Pagos</TableHead>
                <TableHead>Cuenta</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="min-w-56">
                    <p className="font-medium">{member.name}</p>
                    <p className="break-all text-muted-foreground">{member.email}</p>
                  </TableCell>
                  <TableCell>
                    {member.canSeePayments ? <Status tone="ok">Los ve</Status> : <Status tone="off">No los ve</Status>}
                  </TableCell>
                  <TableCell>
                    {member.blocked ? <Status tone="danger">Bloqueada</Status> : <Status tone="ok">Activa</Status>}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-3">
                      <PaymentsAccess organizationId={item.id} member={member} />
                      <RemoveMember organizationId={item.id} member={member} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Nadie de este cliente tiene acceso todavía. Dé acceso a una persona abajo.</EmptyState>
        )}
      </Panel>

      {invitations.length > 0 && (
        <Panel id="invitaciones" title="Invitaciones pendientes">
          <Table caption="Invitaciones pendientes">
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Enlace</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitations.map((invitation) => (
                <TableRow key={invitation.id}>
                  <TableCell className="min-w-56">
                    <p className="font-medium">{invitation.name}</p>
                    <p className="break-all text-muted-foreground">{invitation.email}</p>
                  </TableCell>
                  <TableCell>
                    <Status tone="attention">Vence {formatMoment(invitation.expiresAt)}</Status>
                  </TableCell>
                  <TableCell className="text-right">
                    <RevokeClientInvitation organizationId={item.id} invitation={invitation} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      <Panel
        id="agregar"
        title="Dar acceso a una persona"
        description="Escriba el correo comprobado con el cliente. Si no tiene cuenta, recibe un correo para crear su contraseña."
      >
        <FormBox className="max-w-3xl">
          <AddMember organizationId={item.id} />
        </FormBox>
      </Panel>

      <Panel id="acceso" title="Acceso y eliminación">
        <FormBox className="flex max-w-3xl flex-col gap-6">
          <SuspendOrganization organization={item} />
          <div className="border-t border-border pt-6">
            <DeleteOrganization id={item.id} name={item.name} projects={projects.length} />
          </div>
        </FormBox>
      </Panel>
    </>
  );
}
