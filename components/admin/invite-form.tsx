"use client";

import { useRef, useState, useTransition } from "react";

import { inviteUserAction } from "@/app/admin/actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";

import { RoleCheckboxes, selectedRoles } from "./role-checkboxes";

export function InviteForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = formText(form, "correo").trim();
    setError(undefined);
    setSentTo(undefined);
    startTransition(async () => {
      const result = await inviteUserAction({ email, name: formText(form, "nombre"), roles: selectedRoles(form) });
      if (!result.ok) return setError(result.message);
      formRef.current?.reset();
      setSentTo(email);
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="mt-6 flex max-w-3xl flex-col gap-6">
      <FormError message={error} />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Nombre" name="nombre" autoComplete="off" minLength={2} maxLength={80} />
        <TextField label="Correo electrónico" name="correo" type="email" autoComplete="off" spellCheck={false} />
      </div>
      <RoleCheckboxes />
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Crear usuario</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {sentTo && `Usuario creado. Enviamos el correo a ${sentTo}; el enlace vence en 72 horas.`}
      </p>
    </form>
  );
}
