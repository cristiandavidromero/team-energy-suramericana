import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ManagedHeader } from "@/components/clients/managed-nav";
import { buttonVariants } from "@/components/ui/button";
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

function statusOf(record: RecordRow) {
  if (record.archived) return "Archivado";
  if (!record.visible) return "Oculto";
  return record.waitingForFile ? "El cliente no lo ve: falta mostrar un archivo" : "Marcado como visible";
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

  const renderList = (records: RecordRow[]) => (
    <ul className="max-w-4xl divide-y divide-border border-y border-border">
      {records.map((record) => (
        <li key={record.id} className="py-4">
          <Link
            href={managedPath(id, section, record.id)}
            className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300"
          >
            {record.title}
          </Link>
          <p className="text-sm text-muted-foreground">
            <span className={record.waitingForFile ? "text-sun-300" : undefined}>{statusOf(record)}</span>.{" "}
            {record.files === 1 ? "1 versión de archivo" : `${record.files} versiones de archivo`}
          </p>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <ManagedHeader project={{ id, name: result.projectName }} title={type.plural} section={section} />
      <div className="mt-10">
        <Link href={managedPath(id, section, "nuevo")} className={buttonVariants()}>
          Agregar: {type.name.toLowerCase()}
        </Link>
      </div>
      <div className="mt-10">{active.length > 0 ? renderList(active) : <p>Todavía no hay nada aquí.</p>}</div>
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            Ver los archivados ({archived.length})
          </summary>
          <div className="mt-3">{renderList(archived)}</div>
        </details>
      )}
    </>
  );
}
