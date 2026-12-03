import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ManagedHeader } from "@/components/clients/managed-nav";
import { NewDocument } from "@/components/clients/new-document";
import { NewRecord } from "@/components/clients/record-editor";
import { kindFromSlug } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getManagedProject } from "@/lib/server/managed-projects";
import { usesDirectUpload } from "@/lib/server/private-storage";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Agregar" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

type Props = PageProps<"/admin/proyectos-clientes/[id]/[section]/nuevo">;

export default async function NewRecordPage({ params }: Props) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id, section } = await params;
  const kind = kindFromSlug(section);
  if (!kind) notFound();
  const project = await getManagedProject(access, id).catch(undefinedIfMissing);
  if (!project) notFound();

  return (
    <>
      <ManagedHeader project={project} title={`Agregar: ${recordTypes[kind].name.toLowerCase()}`} section={section} />
      {kind === "documento" ? (
        <NewDocument projectId={project.id} direct={usesDirectUpload()} />
      ) : (
        <>
          <p className="mt-8 max-w-2xl text-muted-foreground">
            Primero guarde los datos. En la siguiente pantalla podrá subir los archivos y mostrarlos al cliente.
          </p>
          <NewRecord
            key={`${id}-${kind}`}
            projectId={project.id}
            kind={kind}
            stages={project.stages.map((stage) => ({ id: stage.id, name: stage.name }))}
          />
        </>
      )}
    </>
  );
}
