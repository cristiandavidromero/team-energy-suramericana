"use client";

import { useEffect, useState } from "react";

import { runAction } from "@/lib/run-action";
import type { ActionResult } from "@/lib/server/action";

import { SaveBar, type SaveError } from "./save-bar";
import { useUnsavedWarning } from "./use-unsaved-warning";

type NewDraftProps<F, D> = {
  empty: F;
  fromForm: (form: F) => { data: D } | { error: string };
  create: (data: D) => Promise<ActionResult<{ id: string }>>;
  /** Página de lo que se creó. */
  pathFor: (id: string) => string;
  label: string;
  children: (form: F, onChange: (update: (form: F) => F) => void) => React.ReactNode;
};

/** Formulario para crear algo. Al guardarlo, abre su página. */
export function NewDraft<F, D>({ empty, fromForm, create, pathFor, label, children }: NewDraftProps<F, D>) {
  const [draft, setDraft] = useState(empty);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<string>();
  const [error, setError] = useState<SaveError>();
  const dirty = !created && JSON.stringify(draft) !== JSON.stringify(empty);
  const unsavedDialog = useUnsavedWarning(dirty);

  async function save() {
    const result = fromForm(draft);
    if ("error" in result) return setError({ message: result.error });
    setPending(true);
    setError(undefined);
    const response = await runAction(() => create(result.data));
    if (!response.ok) {
      setError(response);
      return setPending(false);
    }
    setCreated(response.data.id);
  }

  // Se abre con una carga completa: Next conserva las páginas visitadas, y al
  // volver a "Nuevo" aparecerían los datos de lo que se acaba de crear. Va
  // después de quitar el aviso de cambios sin guardar.
  if (created) return <OpenCreated href={pathFor(created)} />;

  return (
    <div className="mt-10">
      {unsavedDialog}
      {children(draft, setDraft)}
      <SaveBar
        label={label}
        status={dirty ? "Cambios sin guardar" : "Escriba los datos para empezar"}
        error={error}
        pending={pending}
        disabled={!dirty}
        onSave={save}
      />
    </div>
  );
}

function OpenCreated({ href }: { href: string }) {
  // React quita primero el aviso de salida y después ejecuta este efecto.
  useEffect(() => window.location.replace(href), [href]);

  return (
    <p role="status" className="mt-10">
      Se guardó. Abriendo…
    </p>
  );
}
