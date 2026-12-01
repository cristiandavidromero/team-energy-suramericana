import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProjectWorkspace } from "@/components/cms/project-workspace";
import { toLibraryItem } from "@/lib/cms/library-item";
import { formatMoment } from "@/lib/format-moment";
import { getEntry } from "@/lib/server/content";
import { ServiceError } from "@/lib/server/errors";
import { listMedia } from "@/lib/server/media";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Editar proyecto" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ProjectAdminPage({ params }: PageProps<"/admin/proyectos/[id]">) {
  const access = await requirePage("contenido.ver");
  const { id } = await params;
  const [entry, media] = await Promise.all([
    getEntry(access, "proyecto", id).catch((error: unknown) => {
      if (error instanceof ServiceError && error.code === "no_encontrado") return undefined;
      throw error;
    }),
    listMedia(access),
  ]);
  if (!entry) notFound();

  return (
    <>
      <Link
        href="/admin/proyectos"
        className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-sun-300"
      >
        Volver a los proyectos
      </Link>
      <h1 className="mt-2 text-headline break-words">{entry.data.name || "Proyecto sin nombre"}</h1>
      <ProjectWorkspace
        key={entry.id}
        entry={{
          ...entry,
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
        }}
      />
    </>
  );
}
