"use client";

import {
  archiveRecordAction,
  createRecordAction,
  saveRecordAction,
  showRecordAction,
} from "@/app/admin/client-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ContentFields, pathId } from "@/components/cms/content-fields";
import { fieldId } from "@/components/cms/editor-fields";
import { NewDraft } from "@/components/cms/new-draft";
import { emptyValues, toFormValues, type AnyValues } from "@/lib/cms/fields";
import type { RecordKind } from "@/lib/portal/kinds";
import { kindSlug, managedPath } from "@/lib/portal/paths";
import { getRecordType, recordIssues } from "@/lib/portal/record-types";

import { noLibrary, readFields } from "./field-form";
import { RecordFiles, type ManagedFile } from "./record-files";
import { VersionedForm } from "./versioned-form";
import { VisibilityPanel } from "./visibility-panel";

type RecordForm = { values: AnyValues; stageId: string };
type StageOption = { id: string; name: string };

function read(kind: RecordKind, form: RecordForm) {
  const result = readFields(getRecordType(kind).fields, form.values);
  return "error" in result ? result : { data: { data: result.data, stageId: form.stageId } };
}

type RecordInputsProps = {
  kind: RecordKind;
  stages: StageOption[];
  form: RecordForm;
  onChange: (update: (form: RecordForm) => RecordForm) => void;
};

function RecordInputs({ kind, stages, form, onChange }: RecordInputsProps) {
  const stageField = fieldId("etapa");
  return (
    <>
      <ContentFields
        fields={getRecordType(kind).fields}
        value={form.values}
        context={noLibrary}
        onChange={(update) => onChange((current) => ({ ...current, values: update(current.values) }))}
      />
      {kind === "foto" && (
        <div className="mt-7 flex max-w-3xl flex-col gap-2">
          <label htmlFor={stageField} className="text-sm font-medium">
            Etapa (opcional)
          </label>
          <select
            id={stageField}
            value={form.stageId}
            aria-describedby={`${stageField}-ayuda`}
            onChange={(event) => onChange((current) => ({ ...current, stageId: event.target.value }))}
            className="h-11 rounded-md border border-input bg-card px-3.5 text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Ninguna</option>
            {stages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name}
              </option>
            ))}
          </select>
          <p id={`${stageField}-ayuda`} className="text-sm text-muted-foreground">
            El cliente ve la etapa solo si el cronograma es visible.
          </p>
        </div>
      )}
    </>
  );
}

type NewRecordProps = { projectId: string; kind: RecordKind; stages: StageOption[] };

export function NewRecord({ projectId, kind, stages }: NewRecordProps) {
  const { fields } = getRecordType(kind);
  return (
    <NewDraft
      label="Guardar y continuar"
      empty={{ values: toFormValues(fields, emptyValues(fields) as AnyValues), stageId: "" }}
      fromForm={(form: RecordForm) => read(kind, form)}
      create={(input) => createRecordAction(projectId, kind, input)}
      pathFor={(id) => managedPath(projectId, kindSlug[kind], id)}
    >
      {(form, onChange) => <RecordInputs kind={kind} stages={stages} form={form} onChange={onChange} />}
    </NewDraft>
  );
}

type RecordEditorProps = {
  projectId: string;
  record: {
    id: string;
    kind: RecordKind;
    version: number;
    title: string;
    data: AnyValues;
    stageId: string;
    visible: boolean;
    archived: boolean;
    projectVisible: boolean;
    files: ManagedFile[];
  };
  stages: StageOption[];
  /** Subida directa al almacén privado. */
  directUpload: boolean;
};

/** Un registro con sus archivos. El cliente solo ve lo que se marca como visible. */
export function RecordEditor({ projectId, record, stages, directUpload }: RecordEditorProps) {
  const { id, kind, title, data, visible, archived, files } = record;
  const type = getRecordType(kind);
  const missingFile = type.needsFile(data) && !files.some((file) => file.visible);

  let status = "El cliente lo ve.";
  if (archived) status = "Está archivado. El cliente no lo ve.";
  else if (!visible) status = "Está oculto. El cliente no lo ve.";
  else if (missingFile) status = "El cliente no lo ve: falta mostrar uno de sus archivos.";
  else if (!record.projectVisible) status = "Está listo, pero el proyecto sigue oculto.";

  return (
    <VersionedForm
      title="Datos"
      version={record.version}
      current={{ values: toFormValues(type.fields, data), stageId: record.stageId }}
      fromForm={(form) => read(kind, form)}
      save={(current, input) => saveRecordAction(projectId, id, current, input)}
      before={(synced) => (
        <>
          {type.alwaysVisible ? (
            <section aria-label="Lo que ve el cliente" className="mt-10 max-w-3xl">
              <p className="border-l-2 border-sun-500 pl-4 text-lead">
                {archived
                  ? "Está archivado. El cliente no lo ve."
                  : "El cliente lo ve siempre, con todas sus versiones."}
              </p>
              <div className="mt-6">
                <ConfirmButton
                  key={`archivar-${archived}`}
                  label={archived ? "Reactivar" : "Archivar"}
                  subject={title}
                  disabled={!synced}
                  warning={
                    archived
                      ? "Volverá a la lista y el cliente lo verá de nuevo."
                      : "El cliente dejará de verlo y pasará a los archivados. No se borra nada."
                  }
                  action={() => archiveRecordAction(projectId, id, !archived)}
                />
              </div>
            </section>
          ) : (
            <VisibilityPanel
              subject={title}
              visible={visible}
              status={status}
              canShow={!archived}
              showWarning="El cliente verá estos datos y los archivos que estén marcados como visibles."
              hideWarning="El cliente dejará de ver estos datos y sus archivos. No se borra nada."
              issues={[
                ...recordIssues(kind, data).map(({ path, message }) => ({ message, field: pathId(path) })),
                ...(missingFile
                  ? [{ message: "Suba un archivo y muéstrelo al cliente.", field: fieldId("archivo") }]
                  : []),
              ]}
              dirty={!synced}
              action={(next) => showRecordAction(projectId, id, next)}
            >
              <ConfirmButton
                key={`archivar-${archived}`}
                label={archived ? "Reactivar" : "Archivar"}
                subject={title}
                disabled={!synced}
                warning={
                  archived
                    ? "Volverá a la lista, pero seguirá oculto para el cliente."
                    : "El cliente dejará de verlo y pasará a los archivados. No se borra nada."
                }
                action={() => archiveRecordAction(projectId, id, !archived)}
              />
            </VisibilityPanel>
          )}
          <RecordFiles
            projectId={projectId}
            recordId={id}
            accepts={type.files}
            files={files}
            locked={archived}
            direct={directUpload}
            alwaysVisible={type.alwaysVisible}
          />
        </>
      )}
    >
      {(form, onChange) => <RecordInputs kind={kind} stages={stages} form={form} onChange={onChange} />}
    </VersionedForm>
  );
}
