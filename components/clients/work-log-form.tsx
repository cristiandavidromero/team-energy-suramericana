"use client";

import { useRef, useState, useTransition } from "react";

import { addWorkLogAction, deleteWorkLogAction } from "@/app/admin/client-actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { runAction } from "@/lib/run-action";

type WorkLogFormProps = {
  projectId: string;
  today: string;
  /** Actividades del cronograma, para sugerirlas. */
  activities: string[];
};

/** Agrega un día de trabajo a la bitácora. Los totales los calcula el panel. */
export function WorkLogForm({ projectId, today, activities }: WorkLogFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const listId = `actividades-${projectId}`;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      const result = await runAction(() =>
        addWorkLogAction(projectId, {
          day: formText(form, "dia"),
          activity: formText(form, "actividad"),
          people: formText(form, "personas"),
          hoursPerPerson: formText(form, "horas").replace(",", "."),
          modules: formText(form, "modulos"),
          kwp: formText(form, "kwp").replace(",", "."),
          note: formText(form, "nota"),
        }),
      );
      if (!result.ok) return setError(result.message);
      // Conserva la fecha y la actividad: lo normal es cargar varios días seguidos.
      for (const name of ["personas", "horas", "modulos", "kwp", "nota"]) {
        const input = formRef.current?.elements.namedItem(name);
        if (input instanceof HTMLInputElement) input.value = "";
      }
      setSaved(true);
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex flex-col gap-5">
      <FormError message={error} />
      <datalist id={listId}>
        {activities.map((activity) => (
          <option key={activity} value={activity} />
        ))}
      </datalist>
      <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
        <TextField label="Fecha" name="dia" type="date" defaultValue={today} />
        <TextField
          label="Actividad"
          name="actividad"
          list={listId}
          autoComplete="off"
          minLength={2}
          maxLength={160}
          help="Puede elegir una del cronograma o escribir otra."
        />
      </div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <TextField label="Nº personas" name="personas" inputMode="numeric" autoComplete="off" maxLength={3} />
        <TextField label="Horas por persona" name="horas" inputMode="decimal" autoComplete="off" maxLength={4} />
        <TextField
          label="Módulos instalados"
          name="modulos"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          required={false}
        />
        <TextField
          label="Potencia instalada (kWp)"
          name="kwp"
          inputMode="decimal"
          autoComplete="off"
          maxLength={10}
          required={false}
        />
      </div>
      <TextField label="Nota" name="nota" autoComplete="off" maxLength={500} required={false} />
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Agregar a la bitácora</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {saved && "Agregado. Puede cargar otro día."}
      </p>
    </form>
  );
}

export function DeleteWorkLog({ projectId, id, label }: { projectId: string; id: string; label: string }) {
  return (
    <ConfirmButton
      label="Quitar"
      subject={label}
      warning="Se quita este día de la bitácora. Si había un error, agréguelo de nuevo con los datos correctos."
      action={() => deleteWorkLogAction(projectId, id)}
    />
  );
}
