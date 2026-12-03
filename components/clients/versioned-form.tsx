"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { SaveBar, type SaveError } from "@/components/cms/save-bar";
import { useUnsavedWarning } from "@/components/cms/use-unsaved-warning";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/run-action";
import type { ActionResult } from "@/lib/server/action";

type Saved<F> = { version: number; form: F };

type VersionedFormProps<F, D> = {
  /** Lo que está guardado en el servidor. */
  version: number;
  current: F;
  fromForm: (form: F) => { data: D } | { error: string };
  /** `form`: los datos como quedaron guardados, si el servidor los cambió. */
  save: (version: number, data: D) => Promise<ActionResult<{ version: number; form?: F }>>;
  /** Va antes del formulario. `synced`: no hay cambios sin guardar. */
  before?: (synced: boolean, draft: F) => React.ReactNode;
  title: string;
  children: (form: F, onChange: (update: (form: F) => F) => void) => React.ReactNode;
};

/**
 * Formulario con control de versiones. Lo que la persona escribe nunca se
 * reemplaza solo: si otra persona guarda antes, ella decide qué hacer.
 */
export function VersionedForm<F, D>(props: VersionedFormProps<F, D>) {
  const { version, current, fromForm, save, before, title, children } = props;
  const router = useRouter();
  const [saved, setSaved] = useState<Saved<F>>({ version, form: current });
  const [draft, setDraft] = useState(current);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<SaveError>();
  const [notice, setNotice] = useState("");

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.form);
  const newer = version > saved.version;
  const unsavedDialog = useUnsavedWarning(dirty);

  function load() {
    setSaved({ version, form: current });
    setDraft(current);
    setError(undefined);
  }
  // Sin cambios propios, se muestran los datos más nuevos.
  if (newer && !dirty && !pending) load();

  async function submit() {
    const result = fromForm(draft);
    if ("error" in result) return setError({ message: result.error });
    setPending(true);
    setError(undefined);
    setNotice("");
    const response = await runAction(() => save(saved.version, result.data));
    if (response.ok) {
      const form = response.data.form ?? draft;
      setSaved({ version: response.data.version, form });
      setDraft(form);
      setNotice("Cambios guardados.");
    } else {
      setError(response);
      // Trae los datos nuevos para ofrecerlos; lo que la persona escribió no cambia.
      if (response.code === "conflicto") router.refresh();
    }
    setPending(false);
  }

  return (
    <>
      {unsavedDialog}
      {before?.(!dirty && !pending && version === saved.version, draft)}
      <section aria-labelledby="datos" className="mt-16">
        <h2 id="datos" className="mb-8 text-title">
          {title}
        </h2>
        {/* Mientras guarda no se puede escribir: así no se pierde nada al actualizar los datos. */}
        <fieldset disabled={pending} aria-labelledby="datos" className="min-w-0">
          {children(draft, (update) => {
            setNotice("");
            setDraft(update);
          })}
        </fieldset>
        {newer && dirty && !pending && (
          <Alert role="alert" className="mt-10">
            <AlertDescription>
              <p>
                Otra persona cambió estos datos. Copie lo que quiera conservar y abra los datos nuevos. Al abrirlos
                se perderán los cambios que no guardó.
              </p>
              <Button type="button" variant="outline" className="mt-4" onClick={load}>
                Descartar mis cambios y abrir los datos nuevos
              </Button>
            </AlertDescription>
          </Alert>
        )}
        <SaveBar
          label="Guardar cambios"
          status={dirty ? "Cambios sin guardar" : notice || "Todo está guardado"}
          error={error}
          pending={pending}
          disabled={!dirty}
          onSave={submit}
        />
      </section>
    </>
  );
}
