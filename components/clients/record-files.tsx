"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { showFileAction } from "@/app/admin/client-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { fieldId } from "@/components/cms/editor-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { FileStatus } from "@/lib/portal/kinds";
import { filePath } from "@/lib/portal/paths";
import { uploadPrivateFile } from "@/lib/portal/upload-private-file";

export type ManagedFile = {
  id: string;
  number: number;
  name: string;
  /** "1,2 MB" */
  size: string;
  status: FileStatus;
  visible: boolean;
  image: boolean;
  uploadedBy: string;
  /** Fecha y hora de Colombia, lista para mostrar. */
  uploadedAt: string;
};

type RecordFilesProps = {
  projectId: string;
  recordId: string;
  accepts: { pdf: boolean; image: boolean };
  files: ManagedFile[];
  /** Un registro archivado no recibe archivos. */
  locked: boolean;
  /** Subida directa al almacén privado (Vercel Blob). */
  direct: boolean;
};

const statusText: Record<FileStatus, string> = {
  cuarentena: "Sin revisar. Nadie puede abrirlo: súbalo de nuevo.",
  rechazado: "No pasó la revisión y se borró.",
  disponible: "",
};

/** Versiones de un archivo privado. Las anteriores siempre se conservan. */
export function RecordFiles({ projectId, recordId, accepts, files, locked, direct }: RecordFilesProps) {
  return (
    <section aria-labelledby="archivos" className="mt-16 max-w-3xl">
      <h2 id="archivos" className="text-title">
        Archivos
      </h2>
      <p className="mt-3 text-muted-foreground">
        Cada archivo nuevo es otra versión y empieza oculto. Las anteriores se conservan. Para que el cliente vea solo
        la nueva, muéstrela y oculte la anterior.
      </p>
      {files.length > 0 && (
        <ol className="mt-6 divide-y divide-border border-y border-border">
          {files.map((file) => {
            const available = file.status === "disponible";
            return (
              <li key={file.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium break-words">
                    Versión {file.number}: {file.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {file.size}. {file.uploadedAt}, {file.uploadedBy}
                  </p>
                  <p className={file.visible ? "mt-1 text-sm text-sun-300" : "mt-1 text-sm"}>
                    {available ? (file.visible ? "Visible para el cliente" : "Oculto") : statusText[file.status]}
                  </p>
                </div>
                {available && (
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={filePath(file.id)}
                      target={file.image ? "_blank" : undefined}
                      className={buttonVariants({ variant: "ghost" })}
                    >
                      {file.image ? "Abrir" : "Descargar"}
                      <span className="sr-only">
                        {" "}
                        la versión {file.number}
                        {file.image && " en otra pestaña"}
                      </span>
                    </a>
                    <ConfirmButton
                      key={String(file.visible)}
                      label={file.visible ? "Ocultar" : "Mostrar"}
                      subject={`versión ${file.number}`}
                      warning={
                        file.visible
                          ? "El cliente ya no podrá abrir esta versión. No puede recuperar las copias que ya descargó."
                          : "El cliente podrá descargar esta versión cuando también estén visibles el registro y el proyecto."
                      }
                      action={() => showFileAction(projectId, file.id, !file.visible)}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {!locked && <UploadFile projectId={projectId} recordId={recordId} accepts={accepts} direct={direct} />}
    </section>
  );
}

const IMAGES = "image/jpeg,image/png,image/webp";

function UploadFile({ projectId, recordId, accepts, direct }: Pick<RecordFilesProps, "projectId" | "recordId" | "accepts" | "direct">) {
  const id = fieldId("archivo");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const formats = [accepts.pdf && "PDF", accepts.image && "foto JPG, PNG o WebP"].filter(Boolean).join(" o ");

  async function upload() {
    const file = inputRef.current?.files?.[0];
    setError(undefined);
    setMessage("");
    if (!file) return setError("Elija un archivo.");
    setPending(true);
    const result = await uploadPrivateFile(projectId, recordId, file, direct);
    if (result.ok) {
      if (inputRef.current) inputRef.current.value = "";
      setMessage(`Se guardó la versión ${result.number}. Todavía está oculta.`);
    } else {
      setError(result.message);
    }
    // También si falló: un archivo rechazado queda en la lista.
    router.refresh();
    setPending(false);
  }

  return (
    <div role="group" aria-label="Subir un archivo" className="mt-8 flex flex-col gap-5">
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor={id}>Archivo nuevo</FieldLabel>
        <Input
          ref={inputRef}
          id={id}
          type="file"
          accept={[accepts.pdf && "application/pdf", accepts.image && IMAGES].filter(Boolean).join(",")}
          disabled={pending}
          aria-describedby={`${id}-ayuda`}
        />
        <FieldDescription id={`${id}-ayuda`}>
          {formats}. Máximo 20 MB. Las fotos pierden sus datos ocultos, como la ubicación. La revisión automática no
          reemplaza un antivirus: suba solo archivos de confianza.
        </FieldDescription>
      </Field>
      <div>
        <Button type="button" disabled={pending} onClick={upload}>
          {pending && <Spinner data-icon="inline-start" aria-hidden />}
          {pending ? "Subiendo y revisando…" : "Subir archivo"}
        </Button>
      </div>
      <p aria-live="polite" className="text-sm">
        {message}
      </p>
    </div>
  );
}
