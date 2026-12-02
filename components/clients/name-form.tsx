"use client";

import { useRef, useState, useTransition } from "react";

import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { runAction } from "@/lib/run-action";
import type { ActionResult } from "@/lib/server/action";

type NameFormProps = {
  label: string;
  help?: string;
  button: string;
  done: string;
  create: (name: string) => Promise<ActionResult>;
};

/** Crea algo que solo necesita un nombre. */
export function NameForm({ label, help, button, done, create }: NameFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = formText(new FormData(event.currentTarget), "nombre").trim();
    setError(undefined);
    setCreated(undefined);
    startTransition(async () => {
      const result = await runAction(() => create(name));
      if (!result.ok) return setError(result.message);
      formRef.current?.reset();
      setCreated(name);
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="mt-6 flex max-w-md flex-col gap-5">
      <FormError message={error} />
      <TextField label={label} help={help} name="nombre" autoComplete="off" minLength={2} maxLength={120} />
      <SubmitButton pending={pending}>{button}</SubmitButton>
      <p aria-live="polite" className="text-sm">
        {created && `${done}: ${created}.`}
      </p>
    </form>
  );
}
