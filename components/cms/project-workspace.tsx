"use client";

import type { LibraryItem } from "@/lib/cms/library-item";
import type { ProjectData } from "@/lib/cms/project-data";
import { fromDraft, publishIssues, toDraft, type ProjectDraft } from "@/lib/cms/project-form";

import { fieldId } from "./editor-fields";
import { EntryWorkspace, type DraftEditor, type Permissions, type WorkspaceEntry } from "./entry-workspace";
import { ProjectFields } from "./project-fields";

const editor: DraftEditor<ProjectData, ProjectDraft> = {
  toForm: toDraft,
  fromForm: (draft) => {
    const data = fromDraft(draft);
    return data ? { data } : { error: "Revise la potencia antes de guardar." };
  },
  issues: (data) => publishIssues(data).map(({ field, message }) => ({ field: fieldId(field), message })),
};

type ProjectWorkspaceProps = { entry: WorkspaceEntry<ProjectData>; library: LibraryItem[]; can: Permissions };

export function ProjectWorkspace({ entry, library, can }: ProjectWorkspaceProps) {
  return (
    <EntryWorkspace
      type="proyecto"
      entry={entry}
      can={can}
      editor={editor}
      slug={entry.data.slug}
      summary={
        <>
          <dt className="text-muted-foreground">En el Inicio</dt>
          <dd>{entry.data.featured ? "Destacado" : "No"}</dd>
        </>
      }
    >
      {(draft, onChange) => (
        <ProjectFields
          draft={draft}
          onChange={onChange}
          library={library}
          canUpload={can.upload}
          publicSlug={entry.slug}
        />
      )}
    </EntryWorkspace>
  );
}
