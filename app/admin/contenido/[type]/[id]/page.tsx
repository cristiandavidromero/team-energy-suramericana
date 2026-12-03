import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { CmsNotice } from "@/components/cms/cms-notice";
import { ContentWorkspace } from "@/components/cms/content-workspace";
import { contentDefinitions, isFieldType } from "@/lib/cms/definitions";
import type { AnyValues } from "@/lib/cms/fields";
import { toLibraryItem } from "@/lib/cms/library-item";
import { adminPath } from "@/lib/cms/public-paths";
import { isContentType, isSingleType } from "@/lib/cms/type-names";
import { formatMoment } from "@/lib/format-moment";
import { getEntry } from "@/lib/server/content";
import { undefinedIfMissing } from "@/lib/server/errors";
import { listMedia } from "@/lib/server/media";
import { listProjectOptions } from "@/lib/server/project-admin";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Editar contenido" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ContentEntryPage({ params }: PageProps<"/admin/contenido/[type]/[id]">) {
  const access = await requirePage("contenido.ver");
  const { type, id } = await params;
  if (!isContentType(type) || !isFieldType(type)) notFound();

  const [entry, media, projects] = await Promise.all([
    getEntry(access, type, id).catch(undefinedIfMissing),
    listMedia(access),
    listProjectOptions(access),
  ]);
  if (!entry) notFound();

  const definition = contentDefinitions[type];
  const title = definition.title(entry.data as never);
  const single = isSingleType(type);

  return (
    <>
      <PageHeader title={title}>
        <BackLink href={single ? "/admin/contenido" : adminPath(type)}>
          {single ? "Volver al contenido" : `Volver a ${definition.plural.toLowerCase()}`}
        </BackLink>
      </PageHeader>
      <CmsNotice />
      <ContentWorkspace
        key={entry.id}
        type={type}
        entry={{
          ...entry,
          title,
          data: entry.data as AnyValues,
          history: entry.history.map(({ createdAt, ...revision }) => ({
            ...revision,
            savedAt: formatMoment(createdAt),
          })),
        }}
        library={media.map(toLibraryItem)}
        projects={projects}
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
