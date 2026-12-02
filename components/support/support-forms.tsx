"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { createCaseAction, replyCaseAction } from "@/app/mi-team-energy/actions";
import { replyStaffAction, updateCaseAction } from "@/app/admin/client-actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { caseCategories, casePriorities, caseStatuses, type CaseCategory, type CasePriority, type CaseStatus } from "@/lib/portal/kinds";
import { portalPath } from "@/lib/portal/paths";
import { caseCategoryLabel, casePriorityLabel, caseStatusStaffLabel } from "@/lib/portal/support";
import { runAction } from "@/lib/run-action";
import type { ActionResult } from "@/lib/server/action";

function MessageField({ label, help }: { label: string; help?: string }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea id={id} name="mensaje" required minLength={2} maxLength={4000} rows={6} aria-describedby={help ? `${id}-ayuda` : undefined} />
      {help && <FieldDescription id={`${id}-ayuda`}>{help}</FieldDescription>}
    </Field>
  );
}

/** Lo que la persona escribió se conserva hasta que se guarda. */
function useSubmit(send: (form: FormData) => Promise<ActionResult<unknown>>, onDone: (form: HTMLFormElement) => void) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setError(undefined);
    startTransition(async () => {
      const result = await runAction(() => send(form));
      if (result.ok) onDone(element);
      else setError(result.message);
    });
  }
  return { error, pending, submit };
}

const select =
  "h-11 rounded-md border border-input bg-card px-3.5 text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function NewCaseForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const categoryId = useId();
  const { error, pending, submit } = useSubmit(
    async (form) => {
      const result = await createCaseAction(projectId, {
        title: formText(form, "titulo"),
        category: formText(form, "tema") as CaseCategory,
        body: formText(form, "mensaje"),
      });
      if (result.ok) router.push(portalPath(projectId, `soporte/${result.data.id}`));
      return result;
    },
    (form) => form.reset(),
  );

  return (
    <form onSubmit={submit} className="mt-6 flex max-w-2xl flex-col gap-6">
      <FormError message={error} />
      <TextField label="Título" name="titulo" autoComplete="off" minLength={4} maxLength={120} help="Por ejemplo: el inversor muestra una alarma." />
      <div className="flex flex-col gap-2">
        <label htmlFor={categoryId} className="text-sm font-medium">
          Tema
        </label>
        <select id={categoryId} name="tema" required defaultValue="" className={select}>
          <option value="" disabled>
            Elija una opción
          </option>
          {caseCategories.map((category) => (
            <option key={category} value={category}>
              {caseCategoryLabel[category]}
            </option>
          ))}
        </select>
      </div>
      <MessageField label="Qué pasa" help="Cuéntenos qué ve, desde cuándo y qué equipo está afectado. No escriba contraseñas." />
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Crear el caso</SubmitButton>
      </div>
    </form>
  );
}

export function ClientReply({ projectId, caseId }: { projectId: string; caseId: string }) {
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const { error, pending, submit } = useSubmit(
    (form) => replyCaseAction(projectId, caseId, formText(form, "mensaje")),
    (form) => {
      form.reset();
      setSent(true);
      router.refresh();
    },
  );
  return (
    <form onSubmit={submit} onInput={() => setSent(false)} className="flex max-w-2xl flex-col gap-6">
      <FormError message={error} />
      <MessageField label="Su respuesta" />
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Enviar respuesta</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {sent && "Respuesta enviada."}
      </p>
    </form>
  );
}

export function StaffReply({ caseId, closed }: { caseId: string; closed: boolean }) {
  const router = useRouter();
  const [sent, setSent] = useState("");
  const { error, pending, submit } = useSubmit(
    (form) => replyStaffAction(caseId, formText(form, "mensaje"), form.get("interna") === "si"),
    (form) => {
      const internal = new FormData(form).get("interna") === "si";
      form.reset();
      setSent(internal ? "Nota guardada." : "Respuesta enviada. Le avisamos al cliente por correo.");
      router.refresh();
    },
  );
  return (
    <form onSubmit={submit} onInput={() => setSent("")} className="flex max-w-2xl flex-col gap-6">
      <FormError message={error} />
      <MessageField label="Mensaje" help="El correo de aviso no incluye este texto: el cliente lo lee en su portal." />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="interna" value="si" defaultChecked={closed} className="size-4 accent-sun-500" />
        Nota interna: el cliente no la ve
      </label>
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Guardar</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {sent}
      </p>
    </form>
  );
}

type CaseControlsProps = {
  caseId: string;
  version: number;
  status: CaseStatus;
  priority: CasePriority;
  assigneeId: string | null;
  staff: { id: string; name: string }[];
  /** Quien está viendo el caso. */
  userId: string;
};

export function CaseControls(props: CaseControlsProps) {
  const { caseId, version, staff, userId } = props;
  const router = useRouter();
  const id = useId();
  const [saved, setSaved] = useState(false);
  const { error, pending, submit } = useSubmit(
    async (form) => {
      const result = await updateCaseAction(caseId, version, {
        status: formText(form, "estado") as CaseStatus,
        priority: formText(form, "prioridad") as CasePriority,
        assigneeId: formText(form, "asignado"),
      });
      if (!result.ok && result.code === "conflicto") router.refresh();
      return result;
    },
    () => {
      setSaved(true);
      router.refresh();
    },
  );
  const field = (name: string, label: string, options: [string, string][], value: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
        {label}
      </label>
      <select id={`${id}-${name}`} name={name} defaultValue={value} className={select}>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    // La clave vuelve a cargar los valores cuando cambia el caso.
    <form key={version} onSubmit={submit} onInput={() => setSaved(false)} className="flex max-w-3xl flex-col gap-6">
      <FormError message={error} />
      <div className="grid gap-6 sm:grid-cols-3">
        {field("estado", "Estado", caseStatuses.map((status) => [status, caseStatusStaffLabel[status]]), props.status)}
        {field("prioridad", "Prioridad", casePriorities.map((priority) => [priority, casePriorityLabel[priority]]), props.priority)}
        {field(
          "asignado",
          "Persona asignada",
          [["", "Sin asignar"], ...staff.map((person): [string, string] => [person.id, person.id === userId ? `${person.name} (usted)` : person.name])],
          props.assigneeId ?? "",
        )}
      </div>
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Guardar los cambios</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {saved && "Cambios guardados."}
      </p>
    </form>
  );
}
