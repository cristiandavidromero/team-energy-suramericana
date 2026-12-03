"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createRecordAction } from "@/app/admin/client-actions";
import { FormError, formText, TextField } from "@/components/access/form-parts";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { acceptAttribute, acceptedText } from "@/lib/portal/file-kinds";
import { managedPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { uploadPrivateFile } from "@/lib/portal/upload-private-file";
import { runAction } from "@/lib/run-action";

type NewDocumentProps = {
  projectId: string;
  /** Subida directa al almacén privado. */
  direct: boolean;
};

const accepts = recordTypes.documento.files;

/** Nombre, descripción y archivo en un solo paso. El cliente lo ve en cuanto el archivo pasa la revisión. */
export function NewDocument({ projectId, direct }: NewDocumentProps) {
  const id = useId();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<string>();
  const [step, setStep] = useState<"" | "guardando" | "subiendo">("");
  const list = managedPath(projectId, "documentos");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = fileRef.current?.files?.[0];
    setError(undefined);
    if (!file) return setError("Elija el archivo del documento.");

    // Si el documento ya se creó y solo falló el archivo, no se crea otra vez.
    let recordId = created;
    if (!recordId) {
      setStep("guardando");
      const result = await runAction(() =>
        createRecordAction(projectId, "documento", {
          data: { nombre: formText(form, "nombre").trim(), descripcion: formText(form, "descripcion").trim() },
          stageId: "",
        }),
      );
      if (!result.ok) {
        setStep("");
        return setError(result.message);
      }
      recordId = result.data.id;
      setCreated(recordId);
    }

    setStep("subiendo");
    const uploaded = await uploadPrivateFile(projectId, recordId, file, direct);
    if (!uploaded.ok) {
      setStep("");
      return setError(`El documento se creó, pero el archivo no se subió: ${uploaded.message}`);
    }
    router.push(list);
    router.refresh();
  }

  const pending = step !== "";
  return (
    <form
      onSubmit={submit}
      className="mt-10 flex max-w-3xl flex-col gap-6 rounded-lg border border-border bg-card p-5 sm:p-7"
    >
      <FormError message={error} />
      {created && error && (
        <p className="text-sm">
          Puede intentar subirlo otra vez aquí, o{" "}
          <Link
            href={managedPath(projectId, "documentos", created)}
            className="underline underline-offset-4 hover:text-sun-300"
          >
            abrir el documento
          </Link>
          .
        </p>
      )}
      <TextField
        label="Nombre"
        name="nombre"
        autoComplete="off"
        minLength={1}
        maxLength={160}
        disabled={pending || !!created}
      />
      <Field>
        <FieldLabel htmlFor={`${id}-descripcion`}>Descripción (opcional)</FieldLabel>
        <Textarea
          id={`${id}-descripcion`}
          name="descripcion"
          maxLength={600}
          rows={3}
          disabled={pending || !!created}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-archivo`}>Archivo</FieldLabel>
        <Input
          ref={fileRef}
          id={`${id}-archivo`}
          type="file"
          required
          accept={acceptAttribute(accepts)}
          disabled={pending}
          aria-describedby={`${id}-archivo-ayuda`}
        />
        <FieldDescription id={`${id}-archivo-ayuda`}>
          {acceptedText(accepts)}. Máximo 20 MB. El cliente lo ve en cuanto pasa la revisión automática, que no
          reemplaza un antivirus: suba solo archivos de confianza.
        </FieldDescription>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" aria-hidden />}
          {step === "guardando" ? "Guardando…" : step === "subiendo" ? "Subiendo y revisando…" : "Guardar documento"}
        </Button>
        <Link href={list} className="text-sm underline underline-offset-4 hover:text-sun-300">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
