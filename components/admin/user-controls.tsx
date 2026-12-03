"use client";

import { useState, useTransition } from "react";

import {
  deleteUserAction,
  resetSecondFactorAction,
  revokeInvitationAction,
  setStaffRolesAction,
  setUserBlockedAction,
} from "@/app/admin/actions";
import { FormError, SubmitButton } from "@/components/access/form-parts";

import { ConfirmButton } from "./confirm-button";
import { RoleCheckboxes, selectedRoles } from "./role-checkboxes";

type UserControlsProps = {
  user: { id: string; name: string; roles: string[]; blocked: boolean; twoFactorEnabled: boolean };
};

/** Cambios sobre otra persona. El servidor vuelve a comprobar cada uno. */
export function UserControls({ user }: UserControlsProps) {
  return (
    <details className="mt-5">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4 hover:text-sun-300">
        Cambiar el acceso<span className="sr-only"> de {user.name}</span>
      </summary>
      <div className="mt-5 flex flex-col gap-8">
        {/* La clave vuelve a cargar las casillas cuando cambian los roles guardados. */}
        <RolesForm key={user.roles.join()} user={user} />
        <div className="flex flex-wrap gap-3">
          <ConfirmButton
            key={String(user.blocked)}
            label={user.blocked ? "Reactivar" : "Bloquear"}
            subject={user.name}
            warning={
              user.blocked
                ? `${user.name} podrá volver a ingresar.`
                : `Se cerrarán las sesiones de ${user.name}, no podrá ingresar y se anularán las invitaciones que tenga pendientes.`
            }
            action={() => setUserBlockedAction(user.id, !user.blocked)}
          />
          {user.twoFactorEnabled && (
            <ConfirmButton
              label="Restablecer la verificación"
              subject={user.name}
              warning={`Antes de continuar, llame a ${user.name} y compruebe que hizo esta solicitud. Se cerrarán sus sesiones y deberá activar la verificación de nuevo.`}
              action={() => resetSecondFactorAction(user.id)}
            />
          )}
          <ConfirmButton
            label="Eliminar cuenta"
            subject={user.name}
            warning={`${user.name} no podrá volver a ingresar. Se borran su correo, su contraseña, sus roles y su acceso a empresas y proyectos. Lo que hizo sigue en la auditoría con su nombre. No se puede deshacer: si la necesita otra vez, invítela de nuevo.`}
            action={() => deleteUserAction(user.id)}
          />
        </div>
      </div>
    </details>
  );
}

function RolesForm({ user }: UserControlsProps) {
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const roles = selectedRoles(new FormData(event.currentTarget));
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      const result = await setStaffRolesAction(user.id, roles);
      if (result.ok) setSaved(true);
      else setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <FormError message={error} />
      <RoleCheckboxes selected={user.roles} disabled={pending} />
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Guardar roles</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {saved && "Roles guardados."}
      </p>
    </form>
  );
}

export function RevokeInvitation({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmButton
      label="Anular"
      subject={`invitación de ${name}`}
      warning={`El enlace que recibió ${name} dejará de funcionar.`}
      action={() => revokeInvitationAction(id)}
    />
  );
}
