import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/admin/page-parts";
import { ManagedHeader } from "@/components/clients/managed-nav";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RecordEditor } from "@/components/clients/record-editor";
import { formatMoment } from "@/lib/format-moment";
import { formatBytes } from "@/lib/portal/file-limits";
import { kindFromSlug } from "@/lib/portal/paths";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getManagedRecord } from "@/lib/server/managed-projects";
import { usesDirectUpload } from "@/lib/server/private-storage";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Editar registro" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

type Props = PageProps<"/admin/proyectos-clientes/[id]/[section]/[recordId]">;

export default async function RecordPage({ params }: Props) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id, section, recordId } = await params;
  const record = await getManagedRecord(access, id, recordId).catch(undefinedIfMissing);
  if (!record || record.kind !== kindFromSlug(section)) notFound();
  const { deliveries, stages, projectName, files, ...data } = record;

  return (
    <>
      <ManagedHeader project={{ id, name: projectName }} title={record.title} section={section} />
      <RecordEditor
        key={record.id}
        projectId={id}
        stages={stages}
        directUpload={usesDirectUpload()}
        record={{
          ...data,
          files: files.map(({ bytes, createdAt, ...file }) => ({
            ...file,
            size: formatBytes(bytes),
            uploadedAt: formatMoment(createdAt),
          })),
        }}
      />

      <section aria-labelledby="entregas" className="mt-16 max-w-3xl">
        <h2 id="entregas" className="text-title">
          Últimas entregas
        </h2>
        <p className="mt-3 text-muted-foreground">
          Cada vez que alguien abre o descarga un archivo, queda registrado. Las fotos también cuentan al verlas en
          pantalla. Aquí aparecen las últimas 20.
        </p>
        {deliveries.length > 0 ? (
          <Table caption="Últimas entregas">
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead className="text-right">Versión</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveries.map((delivery, index) => (
                <TableRow key={index}>
                  <TableCell>{delivery.userName ?? "Cuenta eliminada"}</TableCell>
                  <TableCell className="text-right font-mono">{delivery.fileNumber}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatMoment(delivery.occurredAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía nadie ha abierto estos archivos.</EmptyState>
        )}
      </section>
    </>
  );
}
