"use client";

import { useState } from "react";

import { contentDefinitions, fieldTypes, typeIssues, type FieldTypeName } from "@/lib/cms/definitions";
import { emptyValues, fromFormValues, toFormValues, type AnyValues, type Fields } from "@/lib/cms/fields";
import type { LibraryItem } from "@/lib/cms/library-item";
import { slugify } from "@/lib/cms/project-form";

import { ContentFields, pathId, type EditorContext } from "./content-fields";
import { EntryWorkspace, type DraftEditor, type Permissions, type WorkspaceEntry } from "./entry-workspace";
import { NewEntry } from "./new-entry";

// Une el formulario general con el área de trabajo común.

const fieldsOf = (type: FieldTypeName) => fieldTypes[type].fields as Fields;

function editorFor(type: FieldTypeName): DraftEditor<AnyValues, AnyValues> {
  const fields = fieldsOf(type);
  return {
    toForm: (data) => toFormValues(fields, data),
    fromForm: (form) => {
      const { data, issues } = fromFormValues(fields, form);
      if (issues.length > 0) return { error: `${issues[0].message}.` };
      // Los mismos límites del servidor: así el mensaje aparece sin enviar nada.
      const checked = contentDefinitions[type].draft.safeParse(data);
      return checked.success ? { data } : { error: checked.error.issues[0]?.message ?? "Revise los datos." };
    },
    issues: (data) => typeIssues(type, data as never).map(({ path, message }) => ({ field: pathId(path), message })),
  };
}

/** Agrega a la biblioteca lo que se sube desde el editor, hasta que la página se actualice. */
function useLibrary(library: LibraryItem[]) {
  const [uploaded, setUploaded] = useState<LibraryItem[]>([]);
  const known = new Set(library.map((item) => item.id));
  return {
    library: [...uploaded.filter((item) => !known.has(item.id)), ...library],
    onUploaded: (item: LibraryItem) =>
      setUploaded((current) => [item, ...current.filter((other) => other.id !== item.id)]),
  };
}

type ContextProps = { library: LibraryItem[]; projects: EditorContext["projects"] };

type FormProps = {
  type: FieldTypeName;
  form: AnyValues;
  onChange: (update: (form: AnyValues) => AnyValues) => void;
  context: EditorContext;
};

function ContentForm({ type, form, onChange, context }: FormProps) {
  /** Propone la dirección con el título, solo si todavía está vacía. */
  function suggestSlug() {
    onChange((current) => {
      if (current.slug !== "") return current;
      const title = current.titulo ?? current.nombre;
      return typeof title === "string" ? { ...current, slug: slugify(title) } : current;
    });
  }
  return (
    <ContentFields fields={fieldsOf(type)} value={form} onChange={onChange} context={context} onTitleBlur={suggestSlug} />
  );
}

type ContentWorkspaceProps = ContextProps & {
  type: FieldTypeName;
  entry: WorkspaceEntry<AnyValues>;
  can: Permissions;
};

export function ContentWorkspace({ type, entry, can, projects, ...props }: ContentWorkspaceProps) {
  const { library, onUploaded } = useLibrary(props.library);
  const { slug } = entry.data;

  return (
    <EntryWorkspace
      type={type}
      entry={entry}
      can={can}
      editor={editorFor(type)}
      slug={typeof slug === "string" ? slug : undefined}
    >
      {(form, onChange) => (
        <ContentForm
          type={type}
          form={form}
          onChange={onChange}
          context={{ library, onUploaded, projects, canUpload: can.upload }}
        />
      )}
    </EntryWorkspace>
  );
}

type NewContentProps = ContextProps & { type: FieldTypeName; canUpload: boolean };

export function NewContent({ type, canUpload, projects, ...props }: NewContentProps) {
  const { library, onUploaded } = useLibrary(props.library);
  const fields = fieldsOf(type);

  return (
    <NewEntry type={type} empty={toFormValues(fields, emptyValues(fields) as AnyValues)} fromForm={editorFor(type).fromForm}>
      {(form, onChange) => (
        <ContentForm
          type={type}
          form={form}
          onChange={onChange}
          context={{ library, onUploaded, projects, canUpload }}
        />
      )}
    </NewEntry>
  );
}
