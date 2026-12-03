"use client";

import { saveProjectAction } from "@/app/admin/client-actions";
import { ContentFields } from "@/components/cms/content-fields";
import { fieldId, TextInput } from "@/components/cms/editor-fields";
import { toFormValues, type AnyValues, type Fields } from "@/lib/cms/fields";
import { projectInfoFields, type ProjectInfo } from "@/lib/portal/record-types";

import { noLibrary, readFields } from "./field-form";
import { VersionedForm } from "./versioned-form";

const fields = projectInfoFields as Fields;

type ProjectEditorProps = {
  project: {
    id: string;
    name: string;
    version: number;
    info: ProjectInfo;
    organizationSuspended: boolean;
  };
};

/** Datos de un proyecto privado. */
export function ProjectEditor({ project }: ProjectEditorProps) {
  const { id, name, version, info, organizationSuspended } = project;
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
      before={() => (
        <p className="mt-10 max-w-3xl border-l-2 border-sun-500 pl-4 text-lead">
          {organizationSuspended
            ? "El acceso de este cliente está suspendido: no ve nada."
            : "El cliente ve este proyecto y solo lo que está marcado como visible."}
        </p>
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
