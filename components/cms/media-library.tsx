"use client";

import { useId, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { archiveMediaAction, deleteMediaAction, updateMediaAction } from "@/app/admin/content-actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { filterItems, type LibraryItem } from "@/lib/cms/library-item";
import { runAction } from "@/lib/run-action";

import { UploadPanel } from "./upload-panel";

export function MediaLibrary({ items, canManage }: { items: LibraryItem[]; canManage: boolean }) {
  const id = useId();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const visible = filterItems(
    items.filter((item) => item.archived === showArchived),
    query,
  );

  return (
    <>
      {canManage && (
        <div className="mt-12 grid gap-12 xl:grid-cols-2">
          {(["imagen", "video"] as const).map((kind) => (
            <section key={kind} aria-labelledby={`${id}-${kind}`}>
              <h2 id={`${id}-${kind}`} className="mb-6 text-title">
                {kind === "imagen" ? "Subir una foto" : "Subir un video"}
              </h2>
              <UploadPanel kind={kind} onUploaded={() => router.refresh()} />
            </section>
          ))}
        </div>
      )}

      <section aria-labelledby={`${id}-biblioteca`} className="mt-16">
        <h2 id={`${id}-biblioteca`} className="text-title">
          Biblioteca
        </h2>
        <div className="mt-6 flex max-w-3xl flex-col gap-5 sm:flex-row sm:items-end">
          <Field className="sm:max-w-sm">
            <FieldLabel htmlFor={`${id}-buscar`}>Buscar</FieldLabel>
            <Input
              id={`${id}-buscar`}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </Field>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
              className="size-4 accent-sun-500"
            />
            Ver los archivados
          </label>
        </div>
        <p role="status" className="mt-5 text-sm text-muted-foreground">
          {visible.length === 1 ? "1 archivo" : `${visible.length} archivos`}
        </p>
        <ul className="mt-5 grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id}>
              <Preview item={item} />
              <p className="mt-3 font-medium break-words">{item.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.kind === "imagen" ? "Foto" : "Video"}.{" "}
                {item.uses === 0
                  ? "No se usa en ningún proyecto."
                  : item.uses === 1
                    ? "Se usa en 1 proyecto, contando versiones anteriores."
                    : `Se usa en ${item.uses} proyectos, contando versiones anteriores.`}
              </p>
              {canManage && <ItemControls item={item} />}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Preview({ item }: { item: LibraryItem }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-card">
      <Image
        src={item.preview}
        alt={item.defaultAlt || item.name}
        fill
        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 100vw"
        className="object-cover"
      />
    </div>
  );
}

function ItemControls({ item }: { item: LibraryItem }) {
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      const result = await runAction(() =>
        updateMediaAction(item.id, {
          name: formText(form, "nombre"),
          defaultAlt: formText(form, "descripcion"),
        }),
      );
      if (result.ok) setSaved(true);
      else setError(result.message);
    });
  }

  return (
    <details className="mt-2">
      <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
        Opciones<span className="sr-only"> de {item.name}</span>
      </summary>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-4">
        <FormError message={error} />
        <TextField label="Nombre" name="nombre" defaultValue={item.name} maxLength={120} autoComplete="off" />
        {item.kind === "imagen" && (
          <TextField
            label="Descripción sugerida"
            help="Se usa al agregar la foto. No cambia los proyectos que ya la tienen."
            name="descripcion"
            defaultValue={item.defaultAlt}
            maxLength={250}
            required={false}
            autoComplete="off"
          />
        )}
        <SubmitButton pending={pending}>Guardar</SubmitButton>
        <p aria-live="polite" className="text-sm">
          {saved && "Cambios guardados."}
        </p>
      </form>
      <div className="mt-3">
        <ConfirmButton
          key={String(item.archived)}
          label={item.archived ? "Reactivar" : "Archivar"}
          subject={item.name}
          warning={
            item.archived
              ? "Se podrá volver a agregar a los proyectos."
              : "No se podrá agregar a otros proyectos. Seguirá en los que ya lo usan y en su historial."
          }
          action={() => archiveMediaAction(item.id, !item.archived)}
        />
      </div>
      <DeleteControl item={item} />
    </details>
  );
}

/** Solo los archivos subidos al panel que ningún contenido usa se pueden eliminar. */
function DeleteControl({ item }: { item: LibraryItem }) {
  if (!item.uploaded) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">Es parte del sitio: se puede archivar, pero no eliminar.</p>
    );
  }
  if (item.uses > 0) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        No se puede eliminar: {item.uses === 1 ? "un contenido lo usa" : `${item.uses} contenidos lo usan`} en alguna
        de sus versiones. Puede archivarlo.
      </p>
    );
  }
  return (
    <div className="mt-3">
      <ConfirmButton
        label="Eliminar"
        subject={item.name}
        warning="Se borra para siempre de la biblioteca y del almacenamiento. No se puede deshacer."
        action={() => deleteMediaAction(item.id)}
      />
    </div>
  );
}
