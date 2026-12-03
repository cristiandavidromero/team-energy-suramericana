import type { Metadata } from "next";

import { ConfirmIdentity } from "@/components/admin/confirm-identity";
import { InviteForm } from "@/components/admin/invite-form";
import { RevokeInvitation, UserControls } from "@/components/admin/user-controls";
import { formatMoment } from "@/lib/format-moment";
import { roleInfo, type Role } from "@/lib/roles";
import { CONFIRMATION_MINUTES } from "@/lib/server/access";
import { listInvitations } from "@/lib/server/invitations";
import { requirePage } from "@/lib/server/session";
import { listUsers } from "@/lib/server/users";

export const metadata: Metadata = { title: "Usuarios" };

const roleNames = (roles: Role[]) => roles.map((role) => roleInfo[role].label).join(", ") || "Sin roles";

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function UsersPage() {
  const access = await requirePage("usuarios.ver");
  const [users, invitations] = await Promise.all([listUsers(access), listInvitations(access)]);
  const canManage = access.permissions.has("usuarios.gestionar");
  const canEdit = canManage && access.confirmed;
  const activeAdmins = users.filter(
    (user) => user.roles.includes("administrador") && !user.blockedAt && user.twoFactorEnabled,
  ).length;

  return (
    <>
      <h1 className="text-headline">Usuarios</h1>

      {activeAdmins < 2 && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          Hay menos de dos administradores activos. Invite a otra persona de confianza: si se pierde un
          acceso, la otra podrá recuperarlo.
        </p>
      )}

      {/* Cerrado: solo se pide el código a quien va a hacer un cambio. */}
      {canManage && !access.confirmed && (
        <details className="mt-10">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4 hover:text-sun-300">
            Invitar o cambiar usuarios
          </summary>
          <ConfirmIdentity minutes={CONFIRMATION_MINUTES} />
        </details>
      )}

      {canEdit && (
        <section aria-labelledby="invitar" className="mt-14">
          <h2 id="invitar" className="text-title">
            Invitar a una persona
          </h2>
          <InviteForm />
        </section>
      )}

      {invitations.length > 0 && (
        <section aria-labelledby="invitaciones" className="mt-14">
          <h2 id="invitaciones" className="text-title">
            Invitaciones pendientes
          </h2>
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium">{invitation.name}</p>
                  <p className="text-sm break-all text-muted-foreground">{invitation.email}</p>
                  <p className="mt-1 text-sm">{roleNames(invitation.roles)}</p>
                  <p className="text-sm text-muted-foreground">
                    {invitation.expired ? "Venció" : "Vence"}: {formatMoment(invitation.expiresAt)}
                  </p>
                </div>
                {canEdit && <RevokeInvitation id={invitation.id} name={invitation.name} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="personas" className="mt-14">
        <h2 id="personas" className="text-title">
          Personas con cuenta
        </h2>
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {users.map((user) => (
            <li key={user.id} className="py-6">
              <p className="font-medium">
                {user.name}
                {user.id === access.userId && <span className="text-muted-foreground"> (usted)</span>}
              </p>
              <p className="text-sm break-all text-muted-foreground">{user.email}</p>
              <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="text-muted-foreground">Estado</dt>
                <dd>{user.blockedAt ? "Bloqueada" : "Activa"}</dd>
                <dt className="text-muted-foreground">Roles</dt>
                <dd>{roleNames(user.roles)}</dd>
                <dt className="text-muted-foreground">Verificación en dos pasos</dt>
                <dd>{user.twoFactorEnabled ? "Activa" : "Pendiente"}</dd>
              </dl>
              {canEdit && user.id !== access.userId && (
                <UserControls
                  user={{
                    id: user.id,
                    name: user.name,
                    roles: user.roles,
                    blocked: user.blockedAt !== null,
                    twoFactorEnabled: user.twoFactorEnabled,
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
