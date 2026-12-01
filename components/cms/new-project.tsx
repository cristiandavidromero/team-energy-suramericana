"use client";

import { useEffect, useState } from "react";

import { createProjectAction } from "@/app/admin/content-actions";
import type { LibraryItem } from "@/lib/cms/library-item";
import { emptyProject, fromDraft } from "@/lib/cms/project-form";
import { runAction } from "@/lib/run-action";

import { ProjectFields } from "./project-fields";
import { SaveBar, type SaveError } from "./save-bar";
import { useUnsavedWarning } from "./use-unsaved-warning";

export function NewProject({ library, canUpload }: { library: LibraryItem[]; canUpload: boolean }) {
  const [draft, setDraft] = useState(emptyProject);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<string>();
  const [error, setError] = useState<SaveError>();
  const data = fromDraft(draft);
  const dirty = !created && JSON.stringify(draft) !== JSON.stringify(emptyProject);
  useUnsavedWarning(dirty);

  async function save() {
    if (!data) return setError({ message: "Revise la potencia antes de guardar." });
    if (!data.name.trim()) return setError({ message: "Escriba el nombre del proyecto." });
    setPending(true);
    setError(undefined);
    const result = await runAction(() => createProjectAction(data));
    if (!result.ok) {
      setError(result);
      return setPending(false);
    }
    setCreated(result.data.id);
  }

  // Se abre con una carga completa: Next conserva las páginas visitadas, y al
  // volver a "Nuevo proyecto" aparecerían los datos de este. Va después de
  // quitar el aviso de cambios sin guardar.
  if (created) {
    return <OpenProject id={created} />;
  }

  return (
    <div className="mt-10">
      <ProjectFields
        draft={draft}
        onChange={(update) => setDraft(update)}
        library={library}
        canUpload={canUpload}
        publicSlug={null}
      />
      <SaveBar
        label="Guardar borrador"
        status={dirty ? "Cambios sin guardar" : "Escriba el nombre para empezar"}
        error={error}
        pending={pending}
        disabled={!dirty}
        onSave={save}
      />
    </div>
  );
}

function OpenProject({ id }: { id: string }) {
  // React quita primero el aviso de salida y después ejecuta este efecto.
  useEffect(() => window.location.replace(`/admin/proyectos/${id}`), [id]);

  return (
    <p role="status" className="mt-10">
      Se guardó el borrador. Abriendo el proyecto…
    </p>
  );
}
