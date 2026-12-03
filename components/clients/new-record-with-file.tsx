"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createRecordAction } from "@/app/admin/client-actions";
import { FormError } from "@/components/access/form-parts";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { emptyValues, toFormValues, type AnyValues } from "@/lib/cms/fields";
import { acceptAttribute, acceptedText } from "@/lib/portal/file-kinds";
import type { RecordKind } from "@/lib/portal/kinds";
import { kindSlug, managedPath } from "@/lib/portal/paths";
import { getRecordType, recordIssues } from "@/lib/portal/record-types";
import { uploadPrivateFile } from "@/lib/portal/upload-private-file";
import { runAction } from "@/lib/run-action";

import { readRecordForm, RecordInputs, type RecordForm, type StageOption } from "./record-editor";

type NewRecordWithFileProps = {
  projectId: string;
  kind: RecordKind;
  stages: StageOption[];
  /** Subida directa al almacén privado. */
  direct: boolean;
};

/**
 * Los datos y el archivo en un solo paso. Al guardar vuelve a la lista. El
 * cliente lo ve en cuanto se crea, y el archivo, en cuanto pasa la revisión.
 */
export function NewRecordWithFile({ projectId, kind, stages, direct }: NewRecordWithFileProps) {
  const id = useId();
  const router = useRouter();
  const type = getRecordType(kind);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<RecordForm>(() => ({
    values: toFormValues(type.fields, emptyValues(type.fields) as AnyValues),
    stageId: "",
  }));
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<string>();
  const [step, setStep] = useState<"" | "guardando" | "subiendo">("");
  const list = managedPath(projectId, kindSlug[kind]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    const file = fileRef.current?.files?.[0];

    // Si ya se creó y solo falló el archivo, no se crea otra vez.
    let recordId = created;
    if (!recordId) {
      const read = readRecordForm(kind, form);
      if ("error" in read) return setError(read.error);
      const [issue] = recordIssues(kind, read.data.data);
      if (issue) return setError(`${issue.message}.`);
      if (!file && type.needsFile(read.data.data)) return setError("Elija el archivo: el cliente lo necesita para verlo.");

      setStep("guardando");
      const result = await runAction(() => createRecordAction(projectId, kind, read.data));
      if (!result.ok) {
        setStep("");
        return setError(result.message);
      }
      recordId = result.data.id;
      setCreated(recordId);
    } else if (!file) {
      return setError("Elija el archivo.");
    }

    if (file) {
      setStep("subiendo");
      const uploaded = await uploadPrivateFile(projectId, recordId, file, direct);
      if (!uploaded.ok) {
        setStep("");
        return setError(`Se guardó, pero el archivo no se subió: ${uploaded.message}`);
      }
    }
    router.push(list);
    router.refresh();
  }

  const pending = step !== "";
  return (
    <form onSubmit={submit} noValidate className="mt-10 flex max-w-3xl flex-col gap-7">
      <FormError message={error} />
      {created && error && (
        <p className="text-sm">
          Puede intentar subirlo otra vez aquí, o{" "}
          <Link
            href={managedPath(projectId, kindSlug[kind], created)}
            className="underline underline-offset-4 hover:text-sun-300"
          >
            abrir lo que se guardó
          </Link>
          .
        </p>
      )}
      <fieldset disabled={pending || !!created} className="contents">
        <RecordInputs kind={kind} stages={stages} form={form} onChange={setForm} />
      </fieldset>
      <Field>
        <FieldLabel htmlFor={`${id}-archivo`}>
          {type.needsFile(form.values) ? "Archivo" : "Archivo (opcional)"}
        </FieldLabel>
        <Input
          ref={fileRef}
          id={`${id}-archivo`}
          type="file"
          accept={acceptAttribute(type.files)}
          disabled={pending}
          aria-describedby={`${id}-archivo-ayuda`}
        />
        <FieldDescription id={`${id}-archivo-ayuda`}>
          {acceptedText(type.files)}. Máximo 20 MB. Podrá agregar más versiones después. El cliente lo ve en cuanto
          pasa la revisión automática, que no reemplaza un antivirus: suba solo archivos de confianza.
        </FieldDescription>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" aria-hidden />}
          {step === "guardando" ? "Guardando…" : step === "subiendo" ? "Subiendo y revisando…" : "Guardar"}
        </Button>
        <Link href={list} className="text-sm underline underline-offset-4 hover:text-sun-300">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
