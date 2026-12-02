"use client";

import { saveProjectAction, showProjectAction } from "@/app/admin/client-actions";
import { ContentFields, pathId } from "@/components/cms/content-fields";
import { fieldId, TextInput } from "@/components/cms/editor-fields";
import { toFormValues, type AnyValues, type Fields } from "@/lib/cms/fields";
import { projectInfoFields, projectIssues, type ProjectInfo } from "@/lib/portal/record-types";

import { noLibrary, readFields } from "./field-form";
import { VersionedForm } from "./versioned-form";
import { VisibilityPanel } from "./visibility-panel";

const fields = projectInfoFields as Fields;

type ProjectEditorProps = {
  project: {
    id: string;
    name: string;
    version: number;
    info: ProjectInfo;
    visible: boolean;
    organizationSuspended: boolean;
  };
};

/** Datos de un proyecto privado. */
export function ProjectEditor({ project }: ProjectEditorProps) {
  const { id, name, version, info, visible, organizationSuspended } = project;
  return (
    <VersionedForm
      title="Editar los datos"
      version={version}
      current={{ name, info: toFormValues(fields, info as AnyValues) }}
      fromForm={(form) => {
        const result = readFields(fields, form.info);
        return "error" in result ? result : { data: { name: form.name, info: result.data } };
      }}
      save={(current, data) => saveProjectAction(id, current, data)}
      before={(synced) => (
        <VisibilityPanel
          subject={name}
          visible={visible}
          status={
            !visible
              ? "Este proyecto está oculto. El cliente no ve nada."
              : organizationSuspended
                ? "Este proyecto está visible, pero la empresa está suspendida. El cliente no ve nada."
                : "El cliente ve este proyecto y solo lo que está marcado como visible."
          }
          showWarning="El cliente verá estos datos y todo lo que ya esté marcado como visible. Revise antes la vista previa."
          hideWarning="El cliente dejará de ver todo el proyecto y sus archivos. No se borra nada."
          issues={projectIssues(info).map(({ path, message }) => ({ message, field: pathId(path) }))}
          dirty={!synced}
          action={(next) => showProjectAction(id, next)}
        />
      )}
    >
      {(form, onChange) => (
        <>
          <div className="mb-10 max-w-3xl">
            <TextInput
              id={fieldId("proyecto")}
              label="Nombre del proyecto"
              value={form.name}
              maxLength={120}
              onChange={(value) => onChange((current) => ({ ...current, name: value }))}
            />
          </div>
          <ContentFields
            fields={fields}
            value={form.info}
            context={noLibrary}
            onChange={(update) => onChange((current) => ({ ...current, info: update(current.info) }))}
          />
        </>
      )}
    </VersionedForm>
  );
}
