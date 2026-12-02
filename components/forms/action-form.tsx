"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { FormError, SubmitButton } from "@/components/access/form-parts";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { runAction } from "@/lib/run-action";
import type { ActionResult } from "@/lib/server/action";

export type FormField = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "textarea" | "date" | "number" | "checkbox" | "radio" | "select";
  help?: string;
  optional?: boolean;
  maxLength?: number;
  defaultValue?: string;
  options?: [value: string, label: string][];
};

type ActionFormProps = {
  fields: FormField[];
  submit: string;
  done: string;
  /** Los valores llegan como texto; las casillas, como "si" o "". */
  action: (values: Record<string, string>) => Promise<ActionResult<unknown>>;
  /** Después de guardar: vaciar el formulario o mantener los valores. */
  reset?: boolean;
  columns?: boolean;
};

/**
 * Formulario sencillo. Si algo falla, lo escrito se conserva; si se guarda,
 * se actualiza la página.
 */
export function ActionForm({ fields, submit, done, action, reset = true, columns = false }: ActionFormProps) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const values = Object.fromEntries(
      fields.map((field) => [field.name, field.type === "checkbox" ? (form.get(field.name) ? "si" : "") : String(form.get(field.name) ?? "")]),
    );
    setError(undefined);
    setMessage("");
    startTransition(async () => {
      const result = await runAction(() => action(values));
      if (!result.ok) return setError(result.message);
      if (reset) element.reset();
      setMessage(done);
      router.refresh();
    });
  }

  const control = (field: FormField) => {
    const fieldId = `${id}-${field.name}`;
    const help = field.help ? `${fieldId}-ayuda` : undefined;
    const label = field.optional ? `${field.label} (opcional)` : field.label;
    const description = field.help && <FieldDescription id={help}>{field.help}</FieldDescription>;
    if (field.type === "checkbox") {
      return (
        <div key={field.name} className={columns ? "sm:col-span-2" : undefined}>
          <label className="flex min-h-11 items-start gap-3 py-2">
            <input type="checkbox" name={field.name} required={!field.optional} aria-describedby={help} className="mt-1 size-4 shrink-0 accent-sun-500" />
            <span>{field.label}</span>
          </label>
          {description}
        </div>
      );
    }
    if (field.type === "radio") {
      return (
        <fieldset key={field.name} aria-describedby={help} className={columns ? "sm:col-span-2" : undefined}>
          <legend className="text-sm font-medium">{label}</legend>
          <div className="mt-2 flex flex-wrap gap-x-6">
            {field.options?.map(([value, text]) => (
              <label key={value} className="flex min-h-11 items-center gap-3">
                <input type="radio" name={field.name} value={value} defaultChecked={field.defaultValue === value} className="size-4 accent-sun-500" />
                {text}
              </label>
            ))}
          </div>
          {description}
        </fieldset>
      );
    }
    if (field.type === "select") {
      return (
        <div key={field.name} className="flex flex-col gap-2">
          <label htmlFor={fieldId} className="text-sm font-medium">
            {label}
          </label>
          <select
            id={fieldId}
            name={field.name}
            required={!field.optional}
            defaultValue={field.defaultValue ?? ""}
            aria-describedby={help}
            className="h-11 rounded-md border border-input bg-card px-3.5 text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="" disabled>
              Elija una opción
            </option>
            {field.options?.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
          {description}
        </div>
      );
    }
    const common = {
      id: fieldId,
      name: field.name,
      required: !field.optional,
      maxLength: field.maxLength,
      defaultValue: field.defaultValue,
      autoComplete: "off",
      "aria-describedby": help,
    };
    return (
      <Field key={field.name} className={field.type === "textarea" && columns ? "sm:col-span-2" : undefined}>
        <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
        {field.type === "textarea" ? <Textarea {...common} rows={5} /> : <Input {...common} type={field.type ?? "text"} inputMode={field.type === "number" ? "numeric" : undefined} />}
        {description}
      </Field>
    );
  };

  return (
    <form onSubmit={onSubmit} onInput={() => setMessage("")} className="mt-6 flex max-w-3xl flex-col gap-6">
      <FormError message={error} />
      <div className={columns ? "grid gap-6 sm:grid-cols-2" : "flex flex-col gap-6"}>{fields.map(control)}</div>
      <div className="max-w-xs">
        <SubmitButton pending={pending}>{submit}</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {message}
      </p>
    </form>
  );
}
