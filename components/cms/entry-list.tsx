import Link from "next/link";

import { draftLabel, visibilityLabel } from "@/lib/cms/entry-labels";
import { adminPath } from "@/lib/cms/public-paths";
import type { ContentType } from "@/lib/cms/type-names";
import type { EntryState } from "@/lib/server/content";

import { DeleteEntryButton } from "./delete-entry-button";
import { MoveButtons } from "./move-buttons";

type EntryListProps = {
  type: ContentType;
  entries: (EntryState & { id: string; title: string })[];
  canPublish: boolean;
  canDelete?: boolean;
  /** Las noticias siempre van por fecha. */
  sortable?: boolean;
};

/** Contenidos de un tipo, con su estado y su orden. */
export function EntryList({ type, entries, canPublish, canDelete = false, sortable = true }: EntryListProps) {
  if (entries.length === 0) return <p className="mt-10">Todavía no hay nada aquí.</p>;
  const canMove = canPublish && sortable;

  return (
    <>
      {canMove && entries.length > 1 && (
        <p className="mt-8 max-w-2xl text-muted-foreground">
          El sitio usa este mismo orden. Al subir o bajar un elemento, el cambio se publica de inmediato.
        </p>
      )}
      <ol className="mt-8 max-w-4xl divide-y divide-border border-y border-border">
        {entries.map((entry, index) => (
          <li key={entry.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <Link
                href={adminPath(type, entry.id)}
                className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300"
              >
                {entry.title}
              </Link>
              <p className="text-sm text-muted-foreground">
                {visibilityLabel[entry.visibility]}
                {entry.draft !== "sin_cambios" && <span className="text-sun-300">. {draftLabel[entry.draft]}</span>}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {canMove && (
                <MoveButtons
                  type={type}
                  id={entry.id}
                  title={entry.title}
                  first={index === 0}
                  last={index === entries.length - 1}
                />
              )}
              {canDelete && <DeleteEntryButton type={type} id={entry.id} title={entry.title} visibility={entry.visibility} />}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
