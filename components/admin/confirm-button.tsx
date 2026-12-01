"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/server/action";

type ConfirmButtonProps = {
  label: string;
  /** Qué va a pasar, antes de confirmarlo. */
  warning: string;
  /** Distingue el botón para los lectores de pantalla. */
  subject: string;
  action: () => Promise<ActionResult>;
};

/** Botón para un cambio delicado: primero explica qué va a pasar y pide confirmarlo. */
export function ConfirmButton({ label, warning, subject, action }: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.ok) setAsking(false);
      else setError(result.message);
    });
  }

  if (!asking) {
    return (
      <Button type="button" variant="outline" aria-label={`${label}: ${subject}`} onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <div role="group" aria-label={`${label}: ${subject}`} className="w-full rounded-md border border-destructive/50 p-4">
      <p>{warning}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" autoFocus variant="destructive" disabled={pending} onClick={confirm}>
          {pending ? "Un momento…" : label}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => setAsking(false)}>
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
