"use client";

import { deleteEntryAction } from "@/app/admin/content-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { deleteWarning } from "@/lib/cms/entry-labels";
import type { ContentType } from "@/lib/cms/type-names";
import type { EntryState } from "@/lib/server/content";


type DeleteEntryButtonProps = { type: ContentType; id: string; title: string; visibility: EntryState["visibility"] };

/** Eliminar un contenido desde la lista. */
export function DeleteEntryButton({ type, id, title, visibility }: DeleteEntryButtonProps) {
  return (
    <ConfirmButton
      label="Eliminar"
      subject={title}
      warning={deleteWarning(visibility)}
      action={() => deleteEntryAction(type, id)}
    />
  );
}
