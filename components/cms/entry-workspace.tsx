"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  deleteEntryAction,
  hideEntryAction,
  publishEntryAction,
  restoreEntryAction,
  returnEntryAction,
  saveEntryAction,
  submitEntryAction,
} from "@/app/admin/content-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { draftLabel, visibilityLabel } from "@/lib/cms/entry-labels";
import { adminPath, ownPagePrefix, previewPath, publicPath } from "@/lib/cms/public-paths";
import { isSingleType, type ContentType } from "@/lib/cms/type-names";
import { runAction } from "@/lib/run-action";
import type { EntryState } from "@/lib/server/content";

import { focusField } from "./editor-fields";
import { SaveBar, type SaveError } from "./save-bar";
import { useUnsavedWarning } from "./use-unsaved-warning";

export type WorkspaceEntry<D> = EntryState & {
  id: string;
  /** Dirección que ve el público. */
  slug: string | null;
  revisionId: string;
  revisionNumber: number;
  publishedRevisionId: string | null;
  title: string;
  data: D;
  history: {
    id: string;
    number: number;
    authorName: string | null;
    restoredFrom: number | null;
    /** Fecha y hora de Colombia, lista para mostrar. */
    savedAt: string;
  }[];
};

export type Permissions = { edit: boolean; publish: boolean; upload: boolean };

export type DraftIssue = { field: string; message: string };

/** Cómo se edita un contenido: `D` son sus datos y `F`, lo que hay en el formulario. */
export type DraftEditor<D, F> = {
  toForm: (data: D) => F;
  /** Los datos para guardar, o el motivo por el que todavía no se puede. */
  fromForm: (form: F) => { data: D } | { error: string };
  /** Lo que falta para publicar. El servidor hace la misma comprobación. */
  issues: (data: D) => DraftIssue[];
};

type EntryWorkspaceProps<D, F> = {
  type: ContentType;
  entry: WorkspaceEntry<D>;
  can: Permissions;
  editor: DraftEditor<D, F>;
  /** Dirección de la última versión, si el contenido tiene página propia. */
  slug?: string;
  /** Otros datos útiles para quien revisa, como pares de `dt` y `dd`. */
  summary?: React.ReactNode;
  children: (form: F, onChange: (update: (form: F) => F) => void) => React.ReactNode;
};

/**
 * Edición, publicación e historial de un contenido. Lo que la persona escribe
 * nunca se reemplaza solo: si llega una versión más nueva, ella decide.
 */
export function EntryWorkspace<D, F>(props: EntryWorkspaceProps<D, F>) {
  const { type, entry, can, editor, slug, summary, children } = props;
  const loaded = () => ({
    revisionId: entry.revisionId,
    number: entry.revisionNumber,
    draft: editor.toForm(entry.data),
  });

  const router = useRouter();
  const [saved, setSaved] = useState(loaded);
  const [draft, setDraft] = useState(saved.draft);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<SaveError>();
  const [notice, setNotice] = useState("");

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.draft);
  const newer = entry.revisionNumber > saved.number;
  useUnsavedWarning(dirty);

  function load() {
    const next = loaded();
    setSaved(next);
    setDraft(next.draft);
    setError(undefined);
  }
  // Sin cambios propios, se abre la versión más nueva (por ejemplo, al restaurar una).
  if (newer && !dirty && !pending) load();

  async function save() {
    const result = editor.fromForm(draft);
    if ("error" in result) return setError({ message: result.error });
    setPending(true);
    setError(undefined);
    const response = await runAction(() => saveEntryAction(type, entry.id, saved.revisionId, result.data));
    if (response.ok) {
      // Se compara con lo que se envió: si escribió algo mientras guardaba, sigue pendiente.
      setSaved({ revisionId: response.data.revisionId, number: response.data.revisionNumber, draft });
      setNotice("Borrador guardado.");
    } else {
      setError(response);
      // Trae la versión nueva para ofrecerla; lo que la persona escribió no cambia.
      if (response.code === "conflicto") router.refresh();
    }
    setPending(false);
  }

  // Solo se publica lo que está guardado y a la vista.
  const synced = !dirty && !pending && entry.revisionId === saved.revisionId;

  return (
    <div className="mt-8">
      <Publishing
        type={type}
        entry={entry}
        can={can}
        slug={slug}
        summary={summary}
        issues={entry.draft === "borrador" ? editor.issues(entry.data) : []}
        synced={synced}
        dirty={dirty}
      />

      {can.edit && (
        <section aria-labelledby="datos" className="mt-16">
          <h2 id="datos" className="mb-8 text-title">
            Datos
          </h2>
          {children(draft, (update) => {
            setNotice("");
            setDraft(update);
          })}
          {newer && dirty && !pending && (
            <Alert role="alert" className="mt-10">
              <AlertDescription>
                <p>
                  Hay una versión más nueva (la {entry.revisionNumber}), así que no podrá
                  guardar sobre la {saved.number}. Copie lo que quiera conservar y abra la versión nueva. Al
                  abrirla se perderán los cambios que no guardó.
                </p>
                <Button type="button" variant="outline" className="mt-4" onClick={load}>
                  Descartar mis cambios y abrir la nueva
                </Button>
              </AlertDescription>
            </Alert>
          )}
          <SaveBar
            label="Guardar borrador"
            status={dirty ? "Cambios sin guardar" : notice || "Todo está guardado"}
            error={error}
            pending={pending}
            disabled={!dirty}
            onSave={save}
          />
        </section>
      )}

      <History type={type} entry={entry} canRestore={can.publish} locked={!synced} />
    </div>
  );
}

type PublishingProps = {
  type: ContentType;
  entry: WorkspaceEntry<unknown>;
  can: Permissions;
  slug?: string;
  summary?: React.ReactNode;
  issues: DraftIssue[];
  synced: boolean;
  dirty: boolean;
};

function Publishing({ type, entry, can, slug, summary, issues, synced, dirty }: PublishingProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const { id, revisionId, title } = entry;
  const ownPage = ownPagePrefix(type) !== undefined;
  const newSlug = ownPage && entry.slug !== null && slug !== entry.slug;
  const single = isSingleType(type);
  const router = useRouter();

  async function submit() {
    setPending(true);
    setError(undefined);
    const result = await runAction(() => submitEntryAction(type, id, revisionId));
    if (!result.ok) setError(result.message);
    setPending(false);
  }

  return (
    <section aria-labelledby="publicacion" className="max-w-3xl">
      <h2 id="publicacion" className="sr-only">
        Publicación
      </h2>
      <dl className="grid gap-x-8 gap-y-3 border-y border-border py-5 sm:grid-cols-[auto_1fr]" aria-live="polite">
        <dt className="text-muted-foreground">En el sitio</dt>
        <dd className="font-medium">{visibilityLabel[entry.visibility]}</dd>
        <dt className="text-muted-foreground">Última versión</dt>
        <dd className="font-medium">
          Versión {entry.revisionNumber}: {draftLabel[entry.draft].toLowerCase()}
        </dd>
        {ownPage && (
          <>
            <dt className="text-muted-foreground">Dirección</dt>
            <dd className="break-all">
              {slug ? publicPath(type, slug) : "Sin definir"}
              {newSlug && (
                <span className="block text-sm">
                  Al publicar, reemplazará a {publicPath(type, entry.slug ?? "")}
                </span>
              )}
            </dd>
          </>
        )}
        {summary}
      </dl>

      {dirty && (
        <p role="status" className="mt-5">
          Guarde sus cambios para verlos en la vista previa o enviarlos a revisión.
        </p>
      )}

      {can.edit && issues.length > 0 && (
        <div className="mt-6">
          <p className="font-medium">Falta para enviar la versión {entry.revisionNumber} a revisión:</p>
          <ul className="mt-2 list-disc pl-5">
            {issues.map((issue, index) => (
              <li key={index} className="py-1">
                <a
                  href={`#${issue.field}`}
                  className="underline underline-offset-4 hover:text-sun-300"
                  onClick={(event) => {
                    // Lleva también el foco, no solo la vista.
                    event.preventDefault();
                    focusField(issue.field);
                  }}
                >
                  {issue.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={previewPath(type, id, revisionId)}
          target="_blank"
          className={buttonVariants({ variant: "outline" })}
        >
          Ver la vista previa<span className="sr-only"> en otra pestaña</span>
        </a>
        {entry.visibility === "publicado" && (
          <a href={publicPath(type, entry.slug ?? "")} target="_blank" className={buttonVariants({ variant: "outline" })}>
            Ver en el sitio<span className="sr-only"> en otra pestaña</span>
          </a>
        )}
        {can.edit && entry.draft === "borrador" && (
          <Button type="button" disabled={!synced || pending || issues.length > 0} onClick={submit}>
            {pending ? "Enviando…" : "Enviar a revisión"}
          </Button>
        )}
        {can.publish && entry.draft === "en_revision" && (
          <>
            <ConfirmButton
              key={`publicar-${revisionId}`}
              variant="default"
              label={`Publicar la versión ${entry.revisionNumber}`}
              subject={title}
              disabled={!synced}
              warning={
                entry.visibility === "oculto"
                  ? "Se guardará como la versión publicada, pero seguirá oculto hasta que elija mostrarlo."
                  : `El público verá esta versión de inmediato. Revise antes la vista previa.${
                      newSlug ? " La dirección anterior llevará a la nueva." : ""
                    }`
              }
              action={() => publishEntryAction(type, id, revisionId)}
            />
            <ConfirmButton
              key={`devolver-${revisionId}`}
              label="Devolver a borrador"
              subject={title}
              disabled={!synced}
              warning="Saldrá de la revisión para que se pueda corregir. Dígale a la persona que lo editó qué debe cambiar: el panel no le envía un aviso."
              action={() => returnEntryAction(type, id, revisionId)}
            />
          </>
        )}
        {can.publish && !single && entry.visibility !== "sin_publicar" && (
          <ConfirmButton
            key={entry.visibility}
            label={entry.visibility === "oculto" ? "Mostrar en el sitio" : "Ocultar del sitio"}
            subject={title}
            warning={
              entry.visibility === "oculto"
                ? "El público volverá a ver la versión publicada."
                : "Dejará de aparecer en el sitio. No se borra, y sus fotos seguirán disponibles para quien tenga el enlace directo."
            }
            action={() => hideEntryAction(type, id, entry.visibility !== "oculto")}
          />
        )}
        {can.publish && !single && entry.visibility !== "publicado" && (
          <ConfirmButton
            label="Eliminar"
            subject={title}
            warning="Se borra para siempre, con todas sus versiones. Sus fotos y videos quedan en la biblioteca. No se puede deshacer."
            action={() => deleteEntryAction(type, id)}
            onDone={() => router.push(adminPath(type))}
          />
        )}
      </div>
      {entry.draft === "en_revision" && !can.publish && (
        <p className="mt-5 text-muted-foreground">
          Una persona con el rol Publicador debe revisarla. Si guarda otro cambio, tendrá que enviarla de nuevo.
        </p>
      )}
    </section>
  );
}

type HistoryProps = { type: ContentType; entry: WorkspaceEntry<unknown>; canRestore: boolean; locked: boolean };

/** Versiones que se ven sin abrir la lista completa. */
const RECENT = 8;

function History({ type, entry, canRestore, locked }: HistoryProps) {
  const renderList = (revisions: WorkspaceEntry<unknown>["history"]) => (
    <ol className="divide-y divide-border border-y border-border">
      {revisions.map((revision) => {
        const latest = revision.id === entry.revisionId;
        const notes = [
          latest && "Última",
          revision.id === entry.publishedRevisionId && "Publicada",
          revision.restoredFrom && `Restaurada desde la versión ${revision.restoredFrom}`,
        ].filter(Boolean);
        return (
          <li key={revision.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div>
              <p className="font-medium">
                Versión {revision.number}
                {notes.length > 0 && <span className="text-muted-foreground"> ({notes.join(", ").toLowerCase()})</span>}
              </p>
              <p className="text-sm text-muted-foreground">
                {revision.savedAt}, {revision.authorName ?? "Importación"}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={previewPath(type, entry.id, revision.id)}
                target="_blank"
                className={buttonVariants({ variant: "ghost" })}
              >
                Ver<span className="sr-only"> la versión {revision.number} en otra pestaña</span>
              </a>
              {canRestore && !latest && (
                <ConfirmButton
                  label="Restaurar"
                  subject={`versión ${revision.number}`}
                  disabled={locked}
                  warning={`Se creará un borrador nuevo con los datos de la versión ${revision.number}. El sitio no cambiará hasta que lo envíe a revisión y lo publique.`}
                  action={() => restoreEntryAction(type, entry.id, revision.id, entry.revisionId)}
                />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
  const older = entry.history.slice(RECENT);

  return (
    <section aria-labelledby="historial" className="mt-16 max-w-3xl">
      <h2 id="historial" className="mb-5 text-title">
        Historial
      </h2>
      {renderList(entry.history.slice(0, RECENT))}
      {older.length > 0 && (
        <details className="mt-3">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            Ver las versiones anteriores ({older.length})
          </summary>
          <div className="mt-3">{renderList(older)}</div>
        </details>
      )}
    </section>
  );
}
