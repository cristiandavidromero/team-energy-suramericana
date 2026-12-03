"use client";

import { ArrowDownIcon, ArrowUpIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// Piezas del editor. Todas reciben su valor y avisan cuando cambia.

/** Los enlaces de "Falta para publicar" llevan a estos campos. */
export const fieldId = (field: string) => `campo-${field}`;

/** Lleva la vista y el foco a un campo. Si no existe, al campo o grupo que lo contiene. */
export function focusField(id: string) {
  for (let current = id; current.includes("-"); current = current.slice(0, current.lastIndexOf("-"))) {
    const field = document.getElementById(current);
    if (!field) continue;
    field.scrollIntoView({ block: "center" });
    field.focus({ preventScroll: true });
    return;
  }
}

/** Mueve el foco después de que React cambie la lista. */
export function focusLater(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

type TextInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: React.ReactNode;
  error?: string;
  multiline?: boolean;
  /** Alto inicial del texto de varias líneas. */
  className?: string;
} & Pick<React.ComponentProps<"input">, "maxLength" | "inputMode" | "type" | "onBlur" | "placeholder" | "list" | "disabled">;

export function TextInput({ id, label, value, onChange, help, error, multiline, className, ...props }: TextInputProps) {
  const describedBy = [error && `${id}-error`, help && `${id}-ayuda`].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    value,
    autoComplete: "off",
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : undefined,
  };
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea
          {...common}
          className={className}
          maxLength={props.maxLength}
          onBlur={props.onBlur as React.FocusEventHandler<HTMLTextAreaElement> | undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input {...common} {...props} onChange={(event) => onChange(event.target.value)} />
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
      {help && <FieldDescription id={`${id}-ayuda`}>{help}</FieldDescription>}
    </Field>
  );
}

type ChoiceProps<T extends string> = {
  id: string;
  legend: string;
  help?: string;
  options: readonly T[];
  labels: Record<T, string>;
  /** Con varias opciones, conserva el orden en que se marcaron. */
  multiple?: boolean;
  value: readonly T[];
  onChange: (value: T[]) => void;
};

export function Choice<T extends string>(props: ChoiceProps<T>) {
  const { id, legend, help, options, labels, multiple, value, onChange } = props;
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={help ? `${id}-ayuda` : undefined} className="outline-none">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-x-6">
        {options.map((option) => (
          <label key={option} className="flex min-h-11 items-center gap-3">
            <input
              type={multiple ? "checkbox" : "radio"}
              name={id}
              value={option}
              checked={value.includes(option)}
              onChange={(event) => {
                if (!multiple) onChange([option]);
                else if (event.target.checked) onChange([...value, option]);
                else onChange(value.filter((item) => item !== option));
              }}
              className="size-4 accent-sun-500"
            />
            {labels[option]}
          </label>
        ))}
      </div>
      {help && (
        <p id={`${id}-ayuda`} className="mt-1 text-sm text-muted-foreground">
          {help}
        </p>
      )}
    </fieldset>
  );
}

type RowButtonsProps = {
  /** Distingue los botones para los lectores de pantalla. */
  subject: string;
  index: number;
  total: number;
  onMove: (to: number) => void;
  onRemove: () => void;
};

/** Subir, bajar y quitar un elemento de una lista. */
export function RowButtons({ subject, index, total, onMove, onRemove }: RowButtonsProps) {
  return (
    <div className="flex gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Subir ${subject}`}
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      >
        <ArrowUpIcon aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Bajar ${subject}`}
        disabled={index === total - 1}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDownIcon aria-hidden />
      </Button>
      <Button type="button" variant="ghost" size="icon" aria-label={`Quitar ${subject}`} onClick={onRemove}>
        <XIcon aria-hidden />
      </Button>
    </div>
  );
}

export function EditorSection({ title, help, children }: { title: string; help?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-10">
      <h3 className="font-heading text-xl font-bold">{title}</h3>
      {help && <p className="mt-2 max-w-2xl text-muted-foreground">{help}</p>}
      <div className="mt-6 flex flex-col gap-7">{children}</div>
    </section>
  );
}
