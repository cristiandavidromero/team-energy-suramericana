"use client";

import { useId, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { LibraryItem } from "@/lib/cms/library-item";
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from "@/lib/cms/media-limits";
import { UploadError, uploadMedia } from "@/lib/cms/upload-media";

type UploadPanelProps = {
  kind: LibraryItem["kind"];
  onUploaded: (item: LibraryItem) => void;
};

/**
 * Sube una foto o un video. También se usa dentro del editor de proyectos, así
 * que no es un <form>: Enter no debe guardar ni enviar nada más.
 */
export function UploadPanel({ kind, onUploaded }: UploadPanelProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [name, setName] = useState("");
  const [alt, setAlt] = useState("");
  const [logo, setLogo] = useState(false);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const image = kind === "imagen";

  async function upload() {
    setMessage("");
    setError(undefined);
    if (!file) return setError(image ? "Elija una foto." : "Elija un video.");
    if (!name.trim()) return setError("Escriba un nombre para encontrarlo.");
    if (image && !alt.trim()) return setError("Describa la foto.");

    setPending(true);
    try {
      const { item, duplicate } = await uploadMedia({ kind, file, name, alt, logo });
      setFile(undefined);
      setName("");
      setAlt("");
      setLogo(false);
      if (inputRef.current) inputRef.current.value = "";
      setMessage(
        !duplicate
          ? `Se agregó "${item.name}" a la biblioteca.`
          : item.archived
            ? `Ya estaba en la biblioteca como "${item.name}", pero está archivado. Reactívelo allí para usarlo.`
            : `Ya estaba en la biblioteca como "${item.name}".`,
      );
      onUploaded(item);
    } catch (cause) {
      setError(cause instanceof UploadError ? cause.message : "No pudimos subir el archivo. Intente de nuevo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div role="group" aria-label={image ? "Subir una foto" : "Subir un video"} className="flex flex-col gap-5">
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor={`${id}-archivo`}>{image ? "Foto" : "Video MP4"}</FieldLabel>
        <Input
          ref={inputRef}
          id={`${id}-archivo`}
          type="file"
          accept={image ? IMAGE_ACCEPT : VIDEO_ACCEPT}
          disabled={pending}
          aria-describedby={`${id}-ayuda`}
          onChange={(event) => setFile(event.target.files?.[0])}
        />
        <FieldDescription id={`${id}-ayuda`}>
          {image
            ? "JPG, PNG o WebP. Se hará más liviana y perderá sus datos ocultos, como la ubicación. Use solo fotos propias o con permiso."
            : "Máximo 30 MB, en formato H.264, optimizado para la web y sin ubicación. Si es más grande, súbalo a YouTube."}{" "}
          El archivo será público, aunque el proyecto siga en borrador.
        </FieldDescription>
      </Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${id}-nombre`}>Nombre en la biblioteca</FieldLabel>
          <Input
            id={`${id}-nombre`}
            value={name}
            maxLength={120}
            disabled={pending}
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        {image && (
          <Field>
            <FieldLabel htmlFor={`${id}-descripcion`}>Qué se ve en la foto</FieldLabel>
            <Input
              id={`${id}-descripcion`}
              value={alt}
              maxLength={250}
              disabled={pending}
              autoComplete="off"
              onChange={(event) => setAlt(event.target.value)}
            />
          </Field>
        )}
      </div>
      {image && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={logo}
            disabled={pending}
            onChange={(event) => setLogo(event.target.checked)}
            className="size-4 accent-sun-500"
          />
          Es un logo con fondo transparente
        </label>
      )}
      <div>
        <Button type="button" disabled={pending} onClick={upload}>
          {pending && <Spinner data-icon="inline-start" aria-hidden />}
          {pending ? "Subiendo…" : image ? "Subir foto" : "Subir video"}
        </Button>
      </div>
      <p aria-live="polite" className="text-sm">
        {message}
      </p>
    </div>
  );
}
