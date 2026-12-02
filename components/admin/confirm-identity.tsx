"use client";

import { useState, useTransition } from "react";

import { confirmIdentityAction } from "@/app/admin/actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";

/** Pide un código de la aplicación antes de permitir cambios delicados. */
export function ConfirmIdentity({ minutes }: { minutes: number }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = formText(new FormData(event.currentTarget), "codigo");
    setError(undefined);
    startTransition(async () => {
      const result = await confirmIdentityAction(code);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <section aria-labelledby="confirmar" className="mt-10 rounded-md border border-sun-500/50 p-6 sm:p-8">
      <h2 id="confirmar" className="text-title">
        Confirme su identidad para hacer cambios
      </h2>
      <p className="mt-3 text-muted-foreground">
        Escriba un código de su aplicación. La confirmación dura {minutes} minutos.
      </p>
      <form onSubmit={submit} className="mt-6 flex max-w-sm flex-col gap-5">
        <FormError message={error} />
        <TextField
          label="Código de verificación"
          name="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
        />
        <SubmitButton pending={pending}>Confirmar</SubmitButton>
      </form>
    </section>
  );
}
