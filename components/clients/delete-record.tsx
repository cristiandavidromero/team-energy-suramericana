"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";

import { deleteRecordAction } from "@/app/admin/client-actions";
import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/run-action";

type DeleteRecordProps = {
  projectId: string;
  recordId: string;
  /** Nombre de lo que se elimina, para la pregunta y los lectores de pantalla. */
  name: string;
  /** Cuántas versiones de archivo se borran con él. */
  files: number;
  /** A dónde ir después; sin él, se queda en la página y la actualiza. */
  afterDelete?: string;
  /** Más pequeño, para las filas de una tabla. */
  compact?: boolean;
};

/** Elimina un registro con sus archivos, después de preguntar en un diálogo. */
export function DeleteRecord({ projectId, recordId, name, files, afterDelete, compact = false }: DeleteRecordProps) {
  const id = useId();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const close = () => {
    if (pending) return;
    setError(undefined);
    dialogRef.current?.close();
  };

  function confirm() {
    setError(undefined);
    startTransition(async () => {
      const result = await runAction(() => deleteRecordAction(projectId, recordId));
      if (!result.ok) return setError(result.message);
      dialogRef.current?.close();
      if (afterDelete) router.push(afterDelete);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={compact ? "sm" : "default"}
        aria-label={`Eliminar: ${name}`}
        onClick={() => dialogRef.current?.showModal()}
        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2Icon aria-hidden data-icon="inline-start" />
        Eliminar
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-titulo`}
        aria-describedby={`${id}-texto`}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-0 text-left text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
      >
        <div className="border-t-4 border-destructive p-6 sm:p-7">
          <h2 id={`${id}-titulo`} className="font-heading text-xl font-semibold break-words">
            ¿Eliminar «{name}»?
          </h2>
          <p id={`${id}-texto`} className="mt-3 leading-relaxed text-muted-foreground">
            {files === 0
              ? "Se borra para siempre y el cliente deja de verlo."
              : `Se borra para siempre con ${files === 1 ? "su archivo" : `sus ${files} versiones de archivo`}, y el cliente deja de verlo.`}{" "}
            No se puede deshacer. Si solo quiere quitarlo de la vista, archívelo.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" autoFocus disabled={pending} onClick={close}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={confirm}>
              {pending ? "Eliminando…" : "Eliminar"}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
