import type { Metadata } from "next";

import { InviteForm } from "@/components/admin/invite-form";
import { ExpandableRow } from "@/components/admin/expandable-row";
import { EmptyState, Figures, FormBox, PageHeader, Panel, Status, Tag } from "@/components/admin/page-parts";
import { SearchableTable } from "@/components/admin/searchable-table";
import { RevokeInvitation, UserControls } from "@/components/admin/user-controls";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoment } from "@/lib/format-moment";
import { isStaffRole, roleInfo, type Role } from "@/lib/roles";
import { listInvitations } from "@/lib/server/invitations";
import { requirePage } from "@/lib/server/session";
import { listUsers } from "@/lib/server/users";

export const metadata: Metadata = { title: "Usuarios" };


// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function UsersPage() {
  const access = await requirePage("usuarios.ver");
  const [users, invitations] = await Promise.all([listUsers(access), listInvitations(access)]);
  const canManage = access.permissions.has("usuarios.gestionar");
  // Sin confirmar la identidad otra vez: el ingreso al panel ya pidió el código.
  const canEdit = canManage;
  const activeAdmins = users.filter(
    (user) => user.roles.includes("administrador") && !user.blockedAt && user.twoFactorEnabled,
  ).length;

  // Equipo: quien tiene algún rol del equipo. Clientes: los demás con el rol Cliente.
  const isClient = (user: (typeof users)[number]) => !user.roles.some(isStaffRole) && user.roles.includes("cliente");
  const team = users.filter((user) => !isClient(user));
  const clients = users.filter(isClient);

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Personas del equipo y de los clientes que tienen cuenta."
        action={
          canEdit && (
            <a href="#crear" className={buttonVariants({ size: "lg" })}>
              Crear usuario
            </a>
          )
        }
      />

      <Figures
        items={[
          { label: "Equipo", value: team.length },
          { label: "Clientes", value: clients.length },
          { label: "Administradores activos", value: activeAdmins },
          { label: "Invitaciones pendientes", value: invitations.filter((item) => !item.expired).length },
        ]}
      />

      {activeAdmins < 2 && (
        <p role="note" className="mt-6 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          Hay menos de dos administradores activos. Cree otro usuario de confianza: si se pierde un acceso, la otra
          persona podrá recuperarlo.
        </p>
      )}

      <Panel id="personas" title="Equipo" description="Personas de Team Energy con acceso al panel.">
        <SearchableTable
          caption="Equipo"
          searchLabel="Buscar por nombre o correo"
          columns={5}
          head={
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Verificación</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
          }
          rows={team.map((user) => {
            const cells = (
              <>
                <TableCell className="min-w-56">
                  <p className="font-medium">
                    {user.name}
                    {user.id === access.userId && <span className="font-normal text-muted-foreground"> (usted)</span>}
                  </p>
                  <p className="text-muted-foreground break-all">{user.email}</p>
                </TableCell>
                <TableCell className="min-w-48">
                  <RoleTags roles={user.roles} />
                </TableCell>
                <TableCell>
                  {user.twoFactorEnabled ? <Status tone="ok">Activa</Status> : <Status tone="attention">Pendiente</Status>}
                </TableCell>
                <TableCell>
                  <AccountStatus blocked={user.blockedAt !== null} />
                </TableCell>
              </>
            );
            return {
              id: user.id,
              text: `${user.name} ${user.email}`,
              row:
                canEdit && user.id !== access.userId ? (
                  <ExpandableRow key={user.id} cells={cells} columns={5} label="Cambiar el acceso" subject={user.name}>
                    <UserControls
                      user={{
                        id: user.id,
                        name: user.name,
                        roles: user.roles,
                        blocked: user.blockedAt !== null,
                        twoFactorEnabled: user.twoFactorEnabled,
                      }}
                    />
                  </ExpandableRow>
                ) : (
                  <TableRow key={user.id}>
                    {cells}
                    <TableCell />
                  </TableRow>
                ),
            };
          })}
        />
      </Panel>

      <Panel
        id="clientes"
        title="Clientes"
        description="Personas de los clientes con acceso al portal. Su acceso se da o se quita en la pestaña Acceso del cliente de cada proyecto."
      >
        {clients.length > 0 ? (
          <SearchableTable
            caption="Clientes"
            searchLabel="Buscar por nombre o correo"
            columns={4}
            head={
              <TableHeader>
                <TableRow>
                  <TableHead>Persona</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Proyecto</TableHead>
                </TableRow>
              </TableHeader>
            }
            rows={clients.map((user) => ({
              id: user.id,
              text: `${user.name} ${user.email}`,
              row: (
                <TableRow key={user.id}>
                  <TableCell className="min-w-56">
                    <p className="font-medium">{user.name}</p>
                    <p className="text-muted-foreground break-all">{user.email}</p>
                  </TableCell>
                  <TableCell>
                    <RoleTags roles={user.roles} />
                  </TableCell>
                  <TableCell>
                    <AccountStatus blocked={user.blockedAt !== null} />
                  </TableCell>
                  <TableCell className="min-w-48">
                    {user.projects.length > 0 ? (
                      <ul className="flex flex-col gap-0.5">
                        {user.projects.map((project) => (
                          <li key={project}>{project}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-muted-foreground">Sin proyecto</span>
                    )}
                  </TableCell>
                </TableRow>
              ),
            }))}
          />
        ) : (
          <EmptyState>Todavía no hay clientes con cuenta.</EmptyState>
        )}
      </Panel>

      {invitations.length > 0 && (
        <Panel
          id="invitaciones"
          title="Invitaciones pendientes"
          description="Personas que todavía no han creado su contraseña."
        >
          <Table caption="Invitaciones pendientes">
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Roles</TableHead>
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
                    <p className="text-muted-foreground break-all">{invitation.email}</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {invitation.roles.map((role) => (
                        <Tag key={role}>{roleInfo[role].label}</Tag>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Status tone={invitation.expired ? "off" : "attention"}>
                      {invitation.expired ? "Venció" : "Vence"} {formatMoment(invitation.expiresAt)}
                    </Status>
                  </TableCell>
                  <TableCell className="text-right">
                    {canEdit && <RevokeInvitation id={invitation.id} name={invitation.name} />}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      {canEdit && (
        <Panel
          id="crear"
          title="Crear usuario"
          description="Para personas del equipo. La persona recibe un correo para crear su contraseña y activar la verificación en dos pasos. Los clientes no se crean aquí: se les da acceso en la pestaña Acceso del cliente de su proyecto, y solo usan correo y contraseña."
        >
          <FormBox>
            <InviteForm />
          </FormBox>
        </Panel>
      )}
    </>
  );
}

function RoleTags({ roles }: { roles: Role[] }) {
  if (roles.length === 0) return <span className="text-muted-foreground">Sin roles</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {roles.map((role) => (
        <Tag key={role}>{roleInfo[role].label}</Tag>
      ))}
    </div>
  );
}

function AccountStatus({ blocked }: { blocked: boolean }) {
  return blocked ? <Status tone="danger">Bloqueada</Status> : <Status tone="ok">Activa</Status>;
}
