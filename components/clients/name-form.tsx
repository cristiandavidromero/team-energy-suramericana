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

type RenameFormProps = {
  label: string;
  /** Lo que se cambia, para los lectores de pantalla: «de la empresa X». */
  subject: string;
  current: string;
  rename: (name: string) => Promise<ActionResult>;
};

/** Cambia un nombre. Va plegado para no ocupar espacio en la ficha. */
export function RenameForm({ label, subject, current, rename }: RenameFormProps) {
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = formText(new FormData(event.currentTarget), "nombre").trim();
    setError(undefined);
    setDone(false);
    startTransition(async () => {
      const result = await runAction(() => rename(name));
      if (!result.ok) return setError(result.message);
      setDone(true);
    });
  }

  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm underline underline-offset-4 hover:text-sun-300">
        Cambiar nombre<span className="sr-only"> {subject}</span>
      </summary>
      <form onSubmit={submit} className="mt-3 flex max-w-md flex-col gap-4">
        <FormError message={error} />
        <TextField label={label} name="nombre" defaultValue={current} autoComplete="off" minLength={2} maxLength={120} />
        <SubmitButton pending={pending}>Guardar nombre</SubmitButton>
        <p aria-live="polite" className="text-sm">
          {done && "Se cambió el nombre."}
        </p>
      </form>
    </details>
  );
}
