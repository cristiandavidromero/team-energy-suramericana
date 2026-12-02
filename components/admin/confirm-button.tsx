"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/run-action";
import type { ActionResult } from "@/lib/server/action";

type ConfirmButtonProps = {
  label: string;
  /** Qué va a pasar, antes de confirmarlo. */
  warning: string;
  /** Distingue el botón para los lectores de pantalla. */
  subject: string;
  action: () => Promise<ActionResult>;
  /** Para la acción principal de la página. */
  variant?: "default" | "outline";
  disabled?: boolean;
  /** Después de un cambio que se hizo, por ejemplo para salir de lo que se eliminó. */
  onDone?: () => void;
};

/** Botón para un cambio delicado: primero explica qué va a pasar y pide confirmarlo. */
export function ConfirmButton({
  label,
  warning,
  subject,
  action,
  variant = "outline",
  disabled,
  onDone,
}: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);
  // Al cerrar la pregunta, el foco vuelve al botón.
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function close() {
    setAsking(false);
    setClosed(true);
    setError(undefined);
  }

  function confirm() {
    setError(undefined);
    startTransition(async () => {
      const result = await runAction(action);
      if (result.ok) {
        close();
        onDone?.();
      } else setError(result.message);
    });
  }

  if (!asking) {
    return (
      <Button
        type="button"
        variant={variant}
        disabled={disabled}
        autoFocus={closed}
        aria-label={`${label}: ${subject}`}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    );
  }
  return (
    <div role="group" aria-label={`${label}: ${subject}`} className="w-full rounded-md border border-destructive/50 p-4">
      <p>{warning}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" autoFocus variant="destructive" disabled={pending || disabled} onClick={confirm}>
          {pending ? "Un momento…" : label}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={close}>
          Cancelar
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
