import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmptyState, FormBox, Panel, Status } from "@/components/admin/page-parts";
import { ManagedHeader } from "@/components/clients/managed-nav";
import {
  AddMember,
  DeleteClientProject,
  PaymentsAccess,
  ProjectManagers,
  RemoveMember,
  RenameClientProject,
  RevokeClientInvitation,
  SuspendOrganization,
} from "@/components/clients/organization-controls";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoment } from "@/lib/format-moment";
import { managedPath } from "@/lib/portal/paths";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getProjectAccess } from "@/lib/server/organizations";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Acceso del cliente" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ProjectAccessPage({ params }: PageProps<"/admin/proyectos-clientes/[id]/acceso">) {
  const access = await requirePage("clientes.gestionar");
  const { id } = await params;
  const item = await getProjectAccess(access, id).catch(undefinedIfMissing);
  if (!item) notFound();
  const { project, members, invitations, managers } = item;
  const shared = item.projects.length > 1;

  return (
    <>
      <ManagedHeader project={project} title="Acceso del cliente" section="acceso" />

      {item.suspended && (
        <p role="note" className="mt-6 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          El acceso está suspendido: los usuarios no ven este proyecto.
        </p>
      )}
      {shared && (
        <p role="note" className="mt-6 max-w-3xl rounded-md bg-white/[0.04] p-5 leading-relaxed">
          Estos usuarios también ven {item.projects.length - 1 === 1 ? "otro proyecto" : `otros ${item.projects.length - 1} proyectos`}:{" "}
          {item.projects
            .filter((other) => other.id !== project.id)
            .map((other) => other.name)
            .join(", ")}
          .
        </p>
      )}

      <Panel
        id="usuarios"
        title="Usuarios del cliente"
        description="Personas que pueden entrar al portal y ver este proyecto."
      >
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
          <EmptyState>Nadie tiene acceso todavía. Dé acceso a una persona del cliente abajo.</EmptyState>
        )}
      </Panel>

      {invitations.length > 0 && (
        <Panel id="invitaciones" title="Invitaciones pendientes" description="Todavía no han creado su contraseña.">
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

      <Panel id="gestores" title="Gestores" description="Personas del equipo que cargan la información del proyecto.">
        <FormBox className="max-w-3xl">
          <ProjectManagers project={project} managers={managers} permanentId={item.permanentManagerId} />
        </FormBox>
      </Panel>

      <Panel id="proyecto" title="Nombre, acceso y eliminación">
        <FormBox className="flex max-w-3xl flex-col items-start gap-6">
          <RenameClientProject id={project.id} name={project.name} />
          <div className="w-full border-t border-border pt-6">
            <SuspendOrganization organization={{ id: item.id, name: project.name, suspended: item.suspended }} />
          </div>
          <div className="w-full border-t border-border pt-6">
            <DeleteClientProject id={project.id} name={project.name} afterDelete={managedPath()} />
          </div>
        </FormBox>
      </Panel>
    </>
  );
}
