import Link from "next/link";

import { EmptyState, Status, type Tone } from "@/components/admin/page-parts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

const visibilityTone: Record<EntryState["visibility"], Tone> = {
  publicado: "ok",
  oculto: "off",
  sin_publicar: "attention",
};

/** Contenidos de un tipo, con su estado y su orden. */
export function EntryList({ type, entries, canPublish, canDelete = false, sortable = true }: EntryListProps) {
  if (entries.length === 0) return <EmptyState>Todavía no hay nada aquí.</EmptyState>;
  const canMove = canPublish && sortable;
  const actions = canMove || canDelete;

  return (
    <>
      {canMove && entries.length > 1 && (
        <p className="mt-8 max-w-2xl text-muted-foreground">
          El sitio usa este mismo orden. Al subir o bajar un elemento, el cambio se publica de inmediato.
        </p>
      )}
      <Table caption="Contenidos">
        <TableHeader>
          <TableRow>
            {sortable && <TableHead className="w-12 text-right">Orden</TableHead>}
            <TableHead>Título</TableHead>
            <TableHead>En el sitio</TableHead>
            <TableHead>Cambios</TableHead>
            {actions && (
              <TableHead className="text-right">
                <span className="sr-only">Acciones</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry, index) => (
            <TableRow key={entry.id}>
              {sortable && <TableCell className="text-right font-mono text-muted-foreground">{index + 1}</TableCell>}
              <TableCell className="min-w-56">
                <Link
                  href={adminPath(type, entry.id)}
                  className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline"
                >
                  {entry.title}
                </Link>
              </TableCell>
              <TableCell>
                <Status tone={visibilityTone[entry.visibility]}>{visibilityLabel[entry.visibility]}</Status>
              </TableCell>
              <TableCell>
                {entry.draft === "sin_cambios" ? (
                  <span className="whitespace-nowrap text-muted-foreground">Sin cambios</span>
                ) : (
                  <Status tone={entry.draft === "en_revision" ? "info" : "attention"}>{draftLabel[entry.draft]}</Status>
                )}
              </TableCell>
              {actions && (
                <TableCell>
                  <div className="flex items-center justify-end gap-3">
                    {canMove && (
                      <MoveButtons
                        type={type}
                        id={entry.id}
                        title={entry.title}
                        first={index === 0}
                        last={index === entries.length - 1}
                      />
                    )}
                    {canDelete && (
                      <DeleteEntryButton type={type} id={entry.id} title={entry.title} visibility={entry.visibility} />
                    )}
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
