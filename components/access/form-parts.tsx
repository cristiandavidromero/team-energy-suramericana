"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

/** Campo con su etiqueta y, si hace falta, una ayuda. Las contraseñas tienen un botón para verlas. */
export function TextField({
  label,
  help,
  ...props
}: { label: string; help?: string } & Omit<React.ComponentProps<typeof Input>, "id">) {
  const id = useId();
  const describedBy = help ? `${id}-ayuda` : undefined;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {props.type === "password" ? (
        <PasswordInput id={id} aria-describedby={describedBy} {...props} />
      ) : (
        <Input id={id} required aria-describedby={describedBy} {...props} />
      )}
      {help && <FieldDescription id={describedBy}>{help}</FieldDescription>}
    </Field>
  );
}

/** Contraseña con un botón para mostrarla u ocultarla. Empieza oculta. */
function PasswordInput({ id, className, ...props }: React.ComponentProps<typeof Input> & { id: string }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOffIcon : EyeIcon;
  return (
    <div className="relative">
      <Input id={id} required {...props} type={visible ? "text" : "password"} className={`pr-12 ${className ?? ""}`} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-controls={id}
        aria-pressed={visible}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/** Error del formulario. Recibe el foco para que el lector de pantalla lo anuncie. */
export function FormError({ message }: { message?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message) ref.current?.focus();
  }, [message]);

  if (!message) return null;
  return (
    <Alert ref={ref} tabIndex={-1} variant="destructive" className="outline-none">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending && <Spinner data-icon="inline-start" aria-hidden />}
      {pending ? "Un momento…" : children}
    </Button>
  );
}

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

/**
 * Código del enlace, que va después de # y nunca llega al servidor al abrir la
 * página. `null` mientras carga; vacío si el enlace no lo tiene.
 */
export function useLinkToken(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "",
    () => null,
  );
}

/** Lee un texto de un formulario. */
export function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}
