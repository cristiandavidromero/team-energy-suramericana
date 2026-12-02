import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ManagedHeader } from "@/components/clients/managed-nav";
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
          <ol className="mt-6 divide-y divide-border border-y border-border">
            {deliveries.map((delivery, index) => (
              <li key={index} className="py-4">
                <p>
                  {delivery.userName ?? "Cuenta eliminada"}, versión {delivery.fileNumber}
                </p>
                <p className="text-sm text-muted-foreground">{formatMoment(delivery.occurredAt)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-6">Todavía nadie ha abierto estos archivos.</p>
        )}
      </section>
    </>
  );
}
