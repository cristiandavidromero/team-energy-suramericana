"use client";

import type { LibraryItem } from "@/lib/cms/library-item";
import { emptyProject, fromDraft } from "@/lib/cms/project-form";

import { NewEntry } from "./new-entry";
import { ProjectFields } from "./project-fields";

export function NewProject({ library, canUpload }: { library: LibraryItem[]; canUpload: boolean }) {
  return (
    <NewEntry
      type="proyecto"
      empty={emptyProject}
      fromForm={(draft) => {
        const data = fromDraft(draft);
        if (!data) return { error: "Revise la potencia antes de guardar." };
        return data.name.trim() ? { data } : { error: "Escriba el nombre del proyecto." };
      }}
    >
      {(draft, onChange) => (
        <ProjectFields
          draft={draft}
          onChange={onChange}
          library={library}
          canUpload={canUpload}
          publicSlug={null}
        />
      )}
    </NewEntry>
  );
}
