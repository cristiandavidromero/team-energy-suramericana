"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

/** Campo con su etiqueta y, si hace falta, una ayuda. */
export function TextField({
  label,
  help,
  ...props
}: { label: string; help?: string } & Omit<React.ComponentProps<typeof Input>, "id">) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} required aria-describedby={help ? `${id}-ayuda` : undefined} {...props} />
      {help && <FieldDescription id={`${id}-ayuda`}>{help}</FieldDescription>}
    </Field>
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
