"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { closeOtherSessionsAction } from "@/app/admin/actions";
import { BackupCodes } from "@/components/access/backup-codes";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { NewPasswordFields, useNewPassword } from "@/components/access/password-forms";
import { authPost } from "@/lib/auth-request";

import { ConfirmButton } from "./confirm-button";

export function ChangePasswordForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState(false);
  const { error, pending, submit } = useNewPassword(async (newPassword, form) => {
    setSaved(false);
    const result = await authPost("/change-password", {
      currentPassword: formText(form, "actual"),
      newPassword,
    });
    if (!result.ok) return result.message;
    formRef.current?.reset();
    setSaved(true);
    router.refresh();
  });

  return (
    <form ref={formRef} onSubmit={submit} className="mt-6 flex max-w-md flex-col gap-6">
      <FormError message={error} />
      <TextField label="Contraseña actual" name="actual" type="password" autoComplete="current-password" />
      <NewPasswordFields />
      <SubmitButton pending={pending}>Cambiar la contraseña</SubmitButton>
      <p aria-live="polite" className="text-sm">
        {saved && "Contraseña cambiada. Cerramos sus otras sesiones."}
      </p>
    </form>
  );
}

export function NewBackupCodesForm() {
  const [codes, setCodes] = useState<string[]>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = formText(new FormData(event.currentTarget), "contrasena");
    setPending(true);
    setError(undefined);
    const result = await authPost<{ backupCodes: string[] }>("/two-factor/generate-backup-codes", { password });
    if (result.ok) setCodes(result.data.backupCodes);
    else setError(result.message);
    setPending(false);
  }

  if (codes) {
    return (
      <div role="status" className="mt-6 max-w-md">
        <BackupCodes codes={codes} />
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="mt-6 flex max-w-md flex-col gap-6">
      <FormError message={error} />
      <p className="leading-relaxed text-muted-foreground">Al generar códigos nuevos, los anteriores dejan de servir.</p>
      <TextField label="Contraseña" name="contrasena" type="password" autoComplete="current-password" />
      <SubmitButton pending={pending}>Generar códigos nuevos</SubmitButton>
    </form>
  );
}

export function CloseOtherSessions() {
  return (
    <ConfirmButton
      label="Cerrar las otras sesiones"
      subject="su cuenta"
      warning="Tendrá que ingresar de nuevo en los demás dispositivos."
      action={closeOtherSessionsAction}
    />
  );
}
