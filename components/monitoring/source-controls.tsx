"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { createSourceAction, importReadingsAction, showSourceAction } from "@/app/admin/client-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ActionForm } from "@/components/forms/action-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { csvTemplate, MAX_CSV_BYTES } from "@/lib/monitoring/csv";
import { runAction } from "@/lib/run-action";

export function NewSource({ projectId }: { projectId: string }) {
  return (
    <ActionForm
      submit="Agregar la fuente"
      done="Fuente agregada. Ahora cargue sus lecturas."
      fields={[
        { name: "name", label: "Nombre", maxLength: 80, help: "Por ejemplo: inversor principal." },
        { name: "provider", label: "Marca y modelo del equipo", optional: true, maxLength: 120 },
      ]}
      action={(values) => createSourceAction(projectId, { name: values.name, provider: values.provider })}
    />
  );
}

export function ShowSource({ projectId, source }: { projectId: string; source: { id: string; name: string; visible: boolean } }) {
  return (
    <ConfirmButton
      key={String(source.visible)}
      variant={source.visible ? "outline" : "default"}
      label={source.visible ? "Ocultar al cliente" : "Mostrar al cliente"}
      subject={source.name}
      warning={
        source.visible
          ? "El cliente dejará de ver la generación de esta fuente."
          : "El cliente verá la energía de cada día, los totales y la fecha de la última lectura. Revise antes que coincidan con la plataforma del fabricante."
      }
      action={() => showSourceAction(projectId, source.id, !source.visible)}
    />
  );
}

/** Plantilla con el formato que acepta la carga. */
export function TemplateButton() {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        const url = URL.createObjectURL(new Blob([csvTemplate], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "plantilla-generacion.csv";
        link.click();
        URL.revokeObjectURL(url);
      }}
    >
      Descargar la plantilla
    </Button>
  );
}

type Result = { inserted: number; unchanged: number; replaced: number; conflicts: number; problems: { line: number; message: string }[] };

export function UploadReadings({ projectId, sourceId, name }: { projectId: string; sourceId: string; name: string }) {
  const id = useId();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [replace, setReplace] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<Result>();

  async function upload() {
    const file = inputRef.current?.files?.[0];
    setError(undefined);
    setResult(undefined);
    if (!file) return setError("Elija un archivo CSV.");
    if (file.size > MAX_CSV_BYTES) return setError("El archivo pesa más de 1 MB. Divídalo en varios.");
    setPending(true);
    const response = await runAction(async () =>
      importReadingsAction(projectId, sourceId, { fileName: file.name, text: await file.text(), replace }),
    );
    setPending(false);
    if (!response.ok) return setError(response.message);
    setResult(response.data);
    if (inputRef.current) inputRef.current.value = "";
    setReplace(false);
    router.refresh();
  }

  return (
    <div role="group" aria-label={`Cargar lecturas de ${name}`} className="mt-6 flex max-w-2xl flex-col gap-5">
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor={`${id}-archivo`}>Archivo CSV</FieldLabel>
        <Input ref={inputRef} id={`${id}-archivo`} type="file" accept=".csv,text/csv" disabled={pending} aria-describedby={`${id}-ayuda`} />
        <FieldDescription id={`${id}-ayuda`}>
          Una fila por día, con la energía en kWh, tal como la exporta la plataforma del fabricante. Use la plantilla.
        </FieldDescription>
      </Field>
      <label className="flex min-h-11 items-start gap-3">
        <input type="checkbox" checked={replace} disabled={pending} onChange={(event) => setReplace(event.target.checked)} className="mt-1 size-4 accent-sun-500" />
        <span>
          Reemplazar los días que ya tienen otro valor
          <span className="block text-sm text-muted-foreground">Úselo solo para corregir datos. Sin marcarlo, esos días no cambian.</span>
        </span>
      </label>
      <div>
        <Button type="button" disabled={pending} onClick={upload}>
          {pending && <Spinner data-icon="inline-start" aria-hidden />}
          {pending ? "Cargando…" : "Cargar las lecturas"}
        </Button>
      </div>
      <div aria-live="polite">
        {result && (
          <div className="rounded-md border border-border p-5">
            <p>
              {result.inserted} días nuevos, {result.unchanged} sin cambios
              {result.replaced > 0 && `, ${result.replaced} reemplazados`}
              {result.conflicts > 0 && `, ${result.conflicts} con otro valor (no se cambiaron)`}.
            </p>
            {result.problems.length > 0 && (
              <ul className="mt-3 list-disc pl-5 text-sm">
                {result.problems.map((problem) => (
                  <li key={`${problem.line}-${problem.message}`}>
                    Fila {problem.line}: {problem.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
