"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  addMemberAction,
  createProjectAction,
  deleteClientProjectAction,
  removeMemberAction,
  renameClientProjectAction,
  renameOrganizationAction,
  setMemberPaymentsAction,
  revokeClientInvitationAction,
  setProjectManagerAction,
  suspendOrganizationAction,
} from "@/app/admin/client-actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { runAction } from "@/lib/run-action";

import { RenameForm } from "./name-form";

// Cambios de las empresas. El servidor vuelve a comprobar cada uno.

/** Crea el proyecto; aparece en la lista. El acceso del cliente se da después, en su pestaña. */
export function CreateProject() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = formText(new FormData(event.currentTarget), "proyecto").trim();
    setError(undefined);
    setCreated(undefined);
    startTransition(async () => {
      const result = await runAction(() => createProjectAction(name));
      if (!result.ok) return setError(result.message);
      formRef.current?.reset();
      setCreated(name);
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex flex-col gap-5">
      <FormError message={error} />
      <TextField
        label="Nombre del proyecto"
        help="El cliente lo ve de una vez, y la cuenta principal queda asignada."
        name="proyecto"
        autoComplete="off"
        minLength={2}
        maxLength={120}
      />
      <SubmitButton pending={pending}>Crear proyecto</SubmitButton>
      <p aria-live="polite" className="text-sm">
        {created && `Se creó el proyecto «${created}». Ya está en la lista.`}
      </p>
    </form>
  );
}

export function RenameOrganization({ id, name }: { id: string; name: string }) {
  return (
    <RenameForm
      label="Nombre de la empresa o del cliente"
      subject={`de la empresa ${name}`}
      current={name}
      rename={(value) => renameOrganizationAction(id, value)}
    />
  );
}

export function RenameClientProject({ id, name }: { id: string; name: string }) {
  return (
    <RenameForm
      label="Nombre del proyecto"
      subject={`del proyecto ${name}`}
      current={name}
      rename={(value) => renameClientProjectAction(id, value)}
    />
  );
}

export function DeleteClientProject({ id, name, afterDelete }: { id: string; name: string; afterDelete?: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      onDone={afterDelete ? () => router.push(afterDelete) : undefined}
      label="Eliminar proyecto"
      subject={name}
      warning="Se borra para siempre con sus etapas, documentos, fotos, soporte y generación, y se quita el acceso de sus usuarios (sus cuentas quedan). No se puede si tiene pagos registrados. No se puede deshacer."
      action={() => deleteClientProjectAction(id)}
    />
  );
}


type OrganizationProps = { organization: { id: string; name: string; suspended: boolean } };

export function SuspendOrganization({ organization: { id, name, suspended } }: OrganizationProps) {
  return (
    <ConfirmButton
      key={String(suspended)}
      label={suspended ? "Reactivar el acceso" : "Suspender el acceso"}
      subject={name}
      warning={
        suspended
          ? "Sus usuarios volverán a ver los proyectos que estén visibles."
          : "Sus usuarios dejarán de ver estos proyectos de inmediato. No se borra nada."
      }
      action={() => suspendOrganizationAction(id, !suspended)}
    />
  );
}

export function AddMember({ organizationId }: { organizationId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = formText(form, "correo").trim();
    setError(undefined);
    setMessage("");
    startTransition(async () => {
      const result = await runAction(() => addMemberAction(organizationId, { email, name: formText(form, "nombre") }));
      if (!result.ok) return setError(result.message);
      formRef.current?.reset();
      setMessage(
        result.data.invited
          ? `Invitación enviada a ${email}. Vence en 72 horas.`
          : `${email} ya tenía una cuenta. Ahora puede ver los proyectos visibles de esta empresa.`,
      );
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex flex-col gap-6">
      <FormError message={error} />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Nombre" name="nombre" autoComplete="off" minLength={2} maxLength={80} />
        <TextField label="Correo electrónico" name="correo" type="email" autoComplete="off" spellCheck={false} />
      </div>
      <p className="max-w-2xl text-muted-foreground">
        Compruebe el correo con el cliente: esa persona verá todos los proyectos visibles de esta empresa.
      </p>
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Dar acceso</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {message}
      </p>
    </form>
  );
}

type MemberProps = { organizationId: string; member: { id: string; name: string } };

export function RemoveMember({ organizationId, member }: MemberProps) {
  return (
    <ConfirmButton
      label="Quitar"
      subject={member.name}
      warning={`${member.name} dejará de ver los proyectos de esta empresa de inmediato. Su cuenta no se borra.`}
      action={() => removeMemberAction(organizationId, member.id)}
    />
  );
}

type PaymentsAccessProps = { organizationId: string; member: { id: string; name: string; canSeePayments: boolean } };

/** La empresa decide quién ve los pagos. El administrador registra esa decisión. */
export function PaymentsAccess({ organizationId, member }: PaymentsAccessProps) {
  const allowed = member.canSeePayments;
  return (
    <ConfirmButton
      key={String(allowed)}
      label={allowed ? "Quitar los pagos" : "Permitir ver pagos"}
      subject={member.name}
      warning={
        allowed
          ? `${member.name} dejará de ver los pagos de los proyectos de esta empresa.`
          : `${member.name} verá los pagos de los proyectos de esta empresa que los muestren. Hágalo solo si la empresa lo pidió.`
      }
      action={() => setMemberPaymentsAction(organizationId, member.id, !allowed)}
    />
  );
}

type InvitationProps = { organizationId: string; invitation: { id: string; name: string } };

export function RevokeClientInvitation({ organizationId, invitation }: InvitationProps) {
  return (
    <ConfirmButton
      label="Anular"
      subject={`invitación de ${invitation.name}`}
      warning={`El enlace que recibió ${invitation.name} dejará de funcionar.`}
      action={() => revokeClientInvitationAction(organizationId, invitation.id)}
    />
  );
}

type ManagersProps = {
  project: { id: string; name: string; managerIds: string[] };
  managers: { id: string; name: string; active: boolean }[];
  /** Cuenta principal: siempre asignada, sin botón para quitarla. */
  permanentId?: string;
};

/** Gestores de un proyecto. Cada cambio pide confirmación. */
export function ProjectManagers({ project, managers, permanentId }: ManagersProps) {
  const listed = managers.filter((person) => person.active || project.managerIds.includes(person.id));
  if (listed.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        Todavía no hay gestores. Asigne el rol Gestor de proyectos en la sección Usuarios.
      </p>
    );
  }
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {listed.map((person) => {
        const assigned = project.managerIds.includes(person.id);
        const permanent = assigned && person.id === permanentId;
        return (
          <li key={person.id} className="flex flex-wrap items-center justify-between gap-3">
            <p>
              {person.name}{" "}
              <span className="text-sm text-muted-foreground">
                ({assigned ? "asignado a este proyecto" : "sin asignar"}
                {!person.active && ", sin acceso: perdió el rol o su cuenta está bloqueada"})
              </span>
            </p>
            {permanent ? (
              <span className="text-sm text-muted-foreground">Siempre asignada (cuenta principal)</span>
            ) : (
            <ConfirmButton
              key={String(assigned)}
              label={assigned ? "Quitar del proyecto" : "Asignar al proyecto"}
              subject={`${person.name}, ${project.name}`}
              warning={
                assigned
                  ? `${person.name} dejará de ver y editar este proyecto de inmediato.`
                  : `${person.name} podrá ver y editar toda la información de este proyecto.`
              }
              action={() => setProjectManagerAction(project.id, person.id, !assigned)}
            />
            )}
          </li>
        );
      })}
    </ul>
  );
}
