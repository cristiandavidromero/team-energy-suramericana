"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  hideProjectAction,
  publishProjectAction,
  restoreProjectAction,
  returnProjectAction,
  saveProjectAction,
  submitProjectAction,
} from "@/app/admin/content-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { draftLabel, visibilityLabel } from "@/lib/cms/entry-labels";
import type { LibraryItem } from "@/lib/cms/library-item";
import type { ProjectData } from "@/lib/cms/project-data";
import { fromDraft, publishIssues, toDraft } from "@/lib/cms/project-form";
import { runAction } from "@/lib/run-action";
import type { EntryState } from "@/lib/server/content";

import { fieldId } from "./editor-fields";
import { ProjectFields } from "./project-fields";
import { SaveBar, type SaveError } from "./save-bar";
import { useUnsavedWarning } from "./use-unsaved-warning";

export type WorkspaceEntry = EntryState & {
  id: string;
  /** Dirección que ve el público. */
  slug: string | null;
  revisionId: string;
  revisionNumber: number;
  publishedRevisionId: string | null;
  data: ProjectData;
  history: {
    id: string;
    number: number;
    authorName: string | null;
    restoredFrom: number | null;
    /** Fecha y hora de Colombia, lista para mostrar. */
    savedAt: string;
  }[];
};

type ProjectWorkspaceProps = {
  entry: WorkspaceEntry;
  library: LibraryItem[];
  can: { edit: boolean; publish: boolean; upload: boolean };
};

const previewHref = (entryId: string, revisionId: string) => `/vista-previa/proyectos/${entryId}/${revisionId}`;

const loaded = (entry: WorkspaceEntry) => ({
  revisionId: entry.revisionId,
  number: entry.revisionNumber,
  draft: toDraft(entry.data),
});

/**
 * Edición, publicación e historial de un proyecto. Lo que la persona escribe
 * nunca se reemplaza solo: si llega una versión más nueva, ella decide.
 */
export function ProjectWorkspace({ entry, library, can }: ProjectWorkspaceProps) {
  const router = useRouter();
  const [saved, setSaved] = useState(() => loaded(entry));
  const [draft, setDraft] = useState(saved.draft);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<SaveError>();
  const [notice, setNotice] = useState("");

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.draft);
  const newer = entry.revisionNumber > saved.number;
  useUnsavedWarning(dirty);

  function load() {
    const next = loaded(entry);
    setSaved(next);
    setDraft(next.draft);
    setError(undefined);
  }
  // Sin cambios propios, se abre la versión más nueva (por ejemplo, al restaurar una).
  if (newer && !dirty && !pending) load();

  async function save() {
    const data = fromDraft(draft);
    if (!data) return setError({ message: "Revise la potencia antes de guardar." });
    setPending(true);
    setError(undefined);
    const result = await runAction(() => saveProjectAction(entry.id, saved.revisionId, data));
    if (result.ok) {
      // Se compara con lo que se envió: si escribió algo mientras guardaba, sigue pendiente.
      setSaved({ revisionId: result.data.revisionId, number: result.data.revisionNumber, draft });
      setNotice("Borrador guardado.");
    } else {
      setError(result);
      // Trae la versión nueva para ofrecerla; lo que la persona escribió no cambia.
      if (result.code === "conflicto") router.refresh();
    }
    setPending(false);
  }

  // Solo se publica lo que está guardado y a la vista.
  const synced = !dirty && !pending && entry.revisionId === saved.revisionId;

  return (
    <div className="mt-8">
      <Publishing entry={entry} can={can} synced={synced} dirty={dirty} />

      {can.edit && (
        <section aria-labelledby="datos" className="mt-16">
          <h2 id="datos" className="mb-8 text-title">
            Datos del proyecto
          </h2>
          <ProjectFields
            draft={draft}
            onChange={(update) => {
              setNotice("");
              setDraft(update);
            }}
            library={library}
            canUpload={can.upload}
            publicSlug={entry.slug}
          />
          {newer && dirty && !pending && (
            <Alert role="alert" className="mt-10">
              <AlertDescription>
                <p>
                  Hay una versión más nueva de este proyecto (la {entry.revisionNumber}), así que no podrá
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

      <History entry={entry} canRestore={can.publish} locked={!synced} />
    </div>
  );
}

type PublishingProps = Pick<ProjectWorkspaceProps, "entry" | "can"> & { synced: boolean; dirty: boolean };

function Publishing({ entry, can, synced, dirty }: PublishingProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const { id, revisionId, data } = entry;
  const name = data.name || "Proyecto sin nombre";
  const issues = entry.draft === "borrador" ? publishIssues(data) : [];
  const newSlug = entry.slug && data.slug !== entry.slug;

  async function submit() {
    setPending(true);
    setError(undefined);
    const result = await runAction(() => submitProjectAction(id, revisionId));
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
        <dt className="text-muted-foreground">Dirección</dt>
        <dd className="break-all">
          {data.slug ? `/proyectos/${data.slug}` : "Sin definir"}
          {newSlug && <span className="block text-sm">Al publicar, reemplazará a /proyectos/{entry.slug}</span>}
        </dd>
        <dt className="text-muted-foreground">En el Inicio</dt>
        <dd>{data.featured ? "Destacado" : "No"}</dd>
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
                  href={`#${fieldId(issue.field)}`}
                  className="underline underline-offset-4 hover:text-sun-300"
                  onClick={(event) => {
                    // Lleva también el foco, no solo la vista.
                    event.preventDefault();
                    const field = document.getElementById(fieldId(issue.field));
                    field?.scrollIntoView({ block: "center" });
                    field?.focus({ preventScroll: true });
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
          href={previewHref(id, revisionId)}
          target="_blank"
          className={buttonVariants({ variant: "outline" })}
        >
          Ver la vista previa<span className="sr-only"> en otra pestaña</span>
        </a>
        {entry.visibility === "publicado" && (
          <a href={`/proyectos/${entry.slug}`} target="_blank" className={buttonVariants({ variant: "outline" })}>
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
              subject={name}
              disabled={!synced}
              warning={
                entry.visibility === "oculto"
                  ? "Se guardará como la versión publicada, pero el proyecto seguirá oculto hasta que elija mostrarlo."
                  : `El público verá esta versión de inmediato. Revise antes la vista previa.${
                      newSlug ? " La dirección anterior llevará a la nueva." : ""
                    }`
              }
              action={() => publishProjectAction(id, revisionId)}
            />
            <ConfirmButton
              key={`devolver-${revisionId}`}
              label="Devolver a borrador"
              subject={name}
              disabled={!synced}
              warning="Saldrá de la revisión para que se pueda corregir. Dígale a la persona que lo editó qué debe cambiar: el panel no le envía un aviso."
              action={() => returnProjectAction(id, revisionId)}
            />
          </>
        )}
        {can.publish && entry.visibility !== "sin_publicar" && (
          <ConfirmButton
            key={entry.visibility}
            label={entry.visibility === "oculto" ? "Mostrar en el sitio" : "Ocultar del sitio"}
            subject={name}
            warning={
              entry.visibility === "oculto"
                ? "El público volverá a ver la versión publicada."
                : "Dejará de aparecer en el sitio y en los indicadores. No se borra, y sus fotos seguirán disponibles para quien tenga el enlace directo."
            }
            action={() => hideProjectAction(id, entry.visibility !== "oculto")}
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

type HistoryProps = { entry: WorkspaceEntry; canRestore: boolean; locked: boolean };

/** Versiones que se ven sin abrir la lista completa. */
const RECENT = 8;

function History({ entry, canRestore, locked }: HistoryProps) {
  const renderList = (revisions: WorkspaceEntry["history"]) => (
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
                href={previewHref(entry.id, revision.id)}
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
                  action={() => restoreProjectAction(entry.id, revision.id, entry.revisionId)}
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
