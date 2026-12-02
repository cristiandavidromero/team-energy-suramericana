"use client";

import { useRef, useState } from "react";
import { FileTextIcon, ImageIcon, PaperclipIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldTitle } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { BILL_ACCEPT, billLimits, checkBillLimits, MAX_BILL_FILES, tooManyBills } from "@/lib/bill-files";
import { BillFileError, prepareBill } from "@/lib/prepare-bill";
import { cn } from "@/lib/utils";

type BillUploadProps = {
  /** Los archivos viven en el formulario, para no perderlos si hay errores en otros campos. */
  files: File[];
  onFilesChange: (files: File[]) => void;
  preparing: boolean;
  onPreparingChange: (preparing: boolean) => void;
  /** Error que devolvió el servidor. */
  serverError?: string;
  disabled?: boolean;
};

const size = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

function formatSize(bytes: number) {
  return bytes < 1_000_000
    ? `${size.format(Math.max(1, Math.round(bytes / 1000)))} KB`
    : `${size.format(bytes / 1_000_000)} MB`;
}

/** Factura en PDF o foto. Se elige, se toma con la cámara del celular o se arrastra. */
export function BillUpload({
  files,
  onFilesChange,
  preparing,
  onPreparingChange,
  serverError,
  disabled,
}: BillUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [localError, setLocalError] = useState<string>();
  const [edited, setEdited] = useState(false);
  const [dragging, setDragging] = useState(false);

  // El error del servidor deja de valer cuando la persona cambia los archivos.
  const error = localError ?? (edited ? undefined : serverError);
  const blocked = disabled || preparing;

  async function add(selected: File[]) {
    if (selected.length === 0 || blocked) return;
    setEdited(true);
    setLocalError(undefined);
    onPreparingChange(true);
    try {
      // Una por una: varias fotos grandes a la vez pueden agotar la memoria del celular.
      const next = [...files];
      for (const file of selected) {
        // Se revisa la cantidad antes de procesar fotos que no se van a adjuntar.
        if (next.length >= MAX_BILL_FILES) throw new BillFileError(tooManyBills);
        next.push(await prepareBill(file));
      }
      const problem = checkBillLimits(next);
      if (problem) throw new BillFileError(problem);
      onFilesChange(next);
    } catch (cause) {
      setLocalError(
        cause instanceof BillFileError ? cause.message : "No pudimos leer el archivo. Intente de nuevo.",
      );
    } finally {
      onPreparingChange(false);
    }
  }

  function remove(index: number) {
    setEdited(true);
    setLocalError(undefined);
    onFilesChange(files.filter((_, i) => i !== index));
    buttonRef.current?.focus();
  }

  return (
    <Field data-invalid={Boolean(error) || undefined}>
      <FieldTitle id="factura-titulo">Factura de energía (opcional)</FieldTitle>

      <div
        role="group"
        aria-labelledby="factura-titulo"
        onDragOver={(event) => {
          event.preventDefault();
          if (!blocked) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void add([...event.dataTransfer.files]);
        }}
        className={cn(
          "rounded-md border border-dashed border-white/30 p-5 transition-colors sm:p-6",
          dragging && "border-sun-500 bg-sun-500/10",
          error && "border-destructive",
        )}
      >
        {/* Sin `name`: los archivos ya preparados se agregan al enviar. */}
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={BILL_ACCEPT}
          aria-label="Elegir factura"
          onChange={(event) => {
            const selected = [...(event.target.files ?? [])];
            // Permite volver a elegir el mismo archivo después de quitarlo.
            event.target.value = "";
            void add(selected);
          }}
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Button
            ref={buttonRef}
            type="button"
            variant="outline"
            aria-describedby={error ? "factura-ayuda factura-error" : "factura-ayuda"}
            aria-invalid={Boolean(error)}
            // Sigue enfocable mientras prepara los archivos, para no perder el foco.
            aria-disabled={blocked}
            onClick={() => !blocked && inputRef.current?.click()}
            className="shrink-0 aria-disabled:opacity-60"
          >
            {preparing ? (
              <Spinner data-icon="inline-start" aria-hidden />
            ) : (
              <PaperclipIcon data-icon="inline-start" aria-hidden />
            )}
            {preparing ? "Preparando…" : files.length > 0 ? "Agregar otro archivo" : "Elegir PDF o foto"}
          </Button>
          <p className="hidden text-sm text-muted-foreground lg:block">También puede arrastrar los archivos hasta aquí.</p>
        </div>

        {files.length > 0 && (
          <ul aria-label="Archivos adjuntos" className="mt-5 divide-y divide-border border-y border-border">
            {files.map((file, i) => {
              const Icon = file.type === "image/jpeg" ? ImageIcon : FileTextIcon;
              return (
                <li key={`${i}-${file.name}`} className="flex items-center gap-3 py-2">
                  <Icon aria-hidden className="size-5 shrink-0 text-sun-500" />
                  <span className="min-w-0 flex-1 truncate" title={file.name}>
                    {file.name}
                  </span>
                  <span className="shrink-0 font-mono text-sm text-muted-foreground">{formatSize(file.size)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={blocked}
                    aria-label={`Quitar ${file.name}`}
                    onClick={() => remove(i)}
                  >
                    <XIcon aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <FieldDescription id="factura-ayuda">
        {billLimits} Incluya todas las páginas o los dos lados. Si el PDF tiene contraseña, adjunte fotos.
      </FieldDescription>
      <FieldError id="factura-error">{error}</FieldError>
      <p aria-live="polite" className="sr-only">
        {preparing
          ? "Preparando archivos"
          : edited && !error
            ? `Archivos adjuntos: ${files.length}`
            : ""}
      </p>
    </Field>
  );
}
