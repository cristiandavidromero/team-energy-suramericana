"use client";

import { useEffect, useState } from "react";

import { createEntryAction } from "@/app/admin/content-actions";
import { adminPath } from "@/lib/cms/public-paths";
import type { ContentType } from "@/lib/cms/type-names";
import { runAction } from "@/lib/run-action";

import { SaveBar, type SaveError } from "./save-bar";
import { useUnsavedWarning } from "./use-unsaved-warning";

type NewEntryProps<F> = {
  type: ContentType;
  empty: F;
  fromForm: (form: F) => { data: unknown } | { error: string };
  children: (form: F, onChange: (update: (form: F) => F) => void) => React.ReactNode;
};

/** Crea un contenido como borrador y abre su página. */
export function NewEntry<F>({ type, empty, fromForm, children }: NewEntryProps<F>) {
  const [draft, setDraft] = useState(empty);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<string>();
  const [error, setError] = useState<SaveError>();
  const dirty = !created && JSON.stringify(draft) !== JSON.stringify(empty);
  useUnsavedWarning(dirty);

  async function save() {
    const result = fromForm(draft);
    if ("error" in result) return setError({ message: result.error });
    setPending(true);
    setError(undefined);
    const response = await runAction(() => createEntryAction(type, result.data));
    if (!response.ok) {
      setError(response);
      return setPending(false);
    }
    setCreated(response.data.id);
  }

  // Se abre con una carga completa: Next conserva las páginas visitadas, y al
  // volver a "Nuevo" aparecerían los datos de este contenido. Va después de
  // quitar el aviso de cambios sin guardar.
  if (created) return <OpenEntry href={adminPath(type, created)} />;

  return (
    <div className="mt-10">
      {children(draft, setDraft)}
      <SaveBar
        label="Guardar borrador"
        status={dirty ? "Cambios sin guardar" : "Escriba los datos para empezar"}
        error={error}
        pending={pending}
        disabled={!dirty}
        onSave={save}
      />
    </div>
  );
}

function OpenEntry({ href }: { href: string }) {
  // React quita primero el aviso de salida y después ejecuta este efecto.
  useEffect(() => window.location.replace(href), [href]);

  return (
    <p role="status" className="mt-10">
      Se guardó el borrador. Abriendo…
    </p>
  );
}
