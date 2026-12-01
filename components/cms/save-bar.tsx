"use client";

import { FormError } from "@/components/access/form-parts";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ServiceErrorCode } from "@/lib/server/errors";

export type SaveError = { code?: ServiceErrorCode | "error"; message: string };

type SaveBarProps = {
  label: string;
  status: string;
  error: SaveError | undefined;
  pending: boolean;
  disabled: boolean;
  onSave: () => void;
};

/** Barra fija para guardar desde cualquier parte del formulario. */
export function SaveBar({ label, status, error, pending, disabled, onSave }: SaveBarProps) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-12 border-t border-border bg-background px-5 py-4 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
      <FormError message={error?.message} />
      {error?.code === "sin_sesion" && (
        <p className="mt-2 text-sm">
          No cierre esta página.{" "}
          <a href="/acceso" target="_blank" className="underline underline-offset-4 hover:text-sun-300">
            Ingrese en otra pestaña
          </a>{" "}
          con su misma cuenta y vuelva a guardar.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 [&:not(:first-child)]:mt-4">
        <Button type="button" disabled={disabled || pending} onClick={onSave}>
          {pending && <Spinner data-icon="inline-start" aria-hidden />}
          {pending ? "Guardando…" : label}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      </div>
    </div>
  );
}
