"use client";

import { createEntryAction } from "@/app/admin/content-actions";
import { adminPath } from "@/lib/cms/public-paths";
import type { ContentType } from "@/lib/cms/type-names";

import { NewDraft } from "./new-draft";

type NewEntryProps<F> = {
  type: ContentType;
  empty: F;
  fromForm: (form: F) => { data: unknown } | { error: string };
  children: (form: F, onChange: (update: (form: F) => F) => void) => React.ReactNode;
};

/** Crea un contenido como borrador y abre su página. */
export function NewEntry<F>({ type, ...props }: NewEntryProps<F>) {
  return (
    <NewDraft
      {...props}
      label="Guardar borrador"
      create={(data) => createEntryAction(type, data)}
      pathFor={(id) => adminPath(type, id)}
    />
  );
}
