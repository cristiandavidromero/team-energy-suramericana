import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState, Status, type Tone } from "@/components/admin/page-parts";
import { DocumentList } from "@/components/clients/document-list";
import { ManagedHeader } from "@/components/clients/managed-nav";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoment } from "@/lib/format-moment";
import { fileKind } from "@/lib/portal/file-kinds";
import { formatBytes } from "@/lib/portal/file-limits";
import type { RecordKind } from "@/lib/portal/kinds";
import { kindFromSlug, managedPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { undefinedIfMissing } from "@/lib/server/errors";
import { listManagedRecords } from "@/lib/server/managed-projects";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Proyecto de cliente" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

type RecordRow = Awaited<ReturnType<typeof listManagedRecords>>["records"][number];

function statusOf(record: RecordRow): { tone: Tone; text: string } {
  if (record.archived) return { tone: "off", text: "Archivado" };
  if (!record.visible) return { tone: "off", text: "Oculto" };
  return record.waitingForFile
    ? { tone: "attention", text: "El cliente no lo ve: falta mostrar un archivo" }
    : { tone: "ok", text: "Visible para el cliente" };
}

export default async function RecordsPage({ params }: PageProps<"/admin/proyectos-clientes/[id]/[section]">) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id, section } = await params;
  const kind: RecordKind | undefined = kindFromSlug(section);
  if (!kind) notFound();
  const result = await listManagedRecords(access, id, kind).catch(undefinedIfMissing);
  if (!result) notFound();

  const type = recordTypes[kind];
  const active = result.records.filter((record) => !record.archived);
  const archived = result.records.filter((record) => record.archived);

  const renderList = (records: RecordRow[], caption: string) => (
    <Table caption={caption}>
      <TableHeader>
        <TableRow>
          <TableHead>{type.name}</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="text-right">Versiones de archivo</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((record) => {
          const status = statusOf(record);
          return (
            <TableRow key={record.id}>
              <TableCell className="min-w-56">
                <Link
                  href={managedPath(id, section, record.id)}
                  className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline"
                >
                  {record.title}
                </Link>
              </TableCell>
              <TableCell>
                <Status tone={status.tone}>{status.text}</Status>
              </TableCell>
              <TableCell className="text-right font-mono">{record.files}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  return (
    <>
      <ManagedHeader
        project={{ id, name: result.projectName }}
        title={type.plural}
        section={section}
        action={
          <Link href={managedPath(id, section, "nuevo")} className={buttonVariants({ size: "lg" })}>
            Agregar: {type.name.toLowerCase()}
          </Link>
        }
      />
      {kind === "documento" ? (
        <DocumentList
          items={active.map((record) => ({
            id: record.id,
            name: record.title,
            href: managedPath(id, section, record.id),
            description: typeof record.data.descripcion === "string" ? record.data.descripcion : "",
            kind: record.latest ? fileKind(record.latest.contentType) : undefined,
            fileName: record.latest?.name,
            size: record.latest ? formatBytes(record.latest.bytes) : undefined,
            uploadedAt: record.latest ? formatMoment(record.latest.createdAt) : undefined,
            versions: record.files,
          }))}
        />
      ) : active.length > 0 ? (
        renderList(active, type.plural)
      ) : (
        <EmptyState>Todavía no hay nada aquí. Use «Agregar» para crear el primero.</EmptyState>
      )}
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            Ver los archivados ({archived.length})
          </summary>
          {renderList(archived, "Archivados")}
        </details>
      )}
    </>
  );
}
