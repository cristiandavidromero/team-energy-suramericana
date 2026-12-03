import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { ProjectWorkspace } from "@/components/cms/project-workspace";
import { toLibraryItem } from "@/lib/cms/library-item";
import { formatMoment } from "@/lib/format-moment";
import { getEntry } from "@/lib/server/content";
import { undefinedIfMissing } from "@/lib/server/errors";
import { listMedia } from "@/lib/server/media";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Editar proyecto" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ProjectAdminPage({ params }: PageProps<"/admin/proyectos/[id]">) {
  const access = await requirePage("contenido.ver");
  const { id } = await params;
  const [entry, media] = await Promise.all([
    getEntry(access, "proyecto", id).catch(undefinedIfMissing),
    listMedia(access),
  ]);
  if (!entry) notFound();

  return (
    <>
      <PageHeader title={entry.data.name || "Proyecto sin nombre"}>
        <BackLink href="/admin/proyectos">Volver a los proyectos</BackLink>
      </PageHeader>
      <ProjectWorkspace
        key={entry.id}
        entry={{
          ...entry,
          title: entry.data.name || "Proyecto sin nombre",
          history: entry.history.map(({ createdAt, ...revision }) => ({
            ...revision,
            savedAt: formatMoment(createdAt),
          })),
        }}
        library={media.map(toLibraryItem)}
        can={{
          edit: access.permissions.has("contenido.editar"),
          publish: access.permissions.has("contenido.publicar"),
          upload: access.permissions.has("archivos.gestionar"),
          delete: access.permissions.has("contenido.eliminar"),
        }}
      />
    </>
  );
}
