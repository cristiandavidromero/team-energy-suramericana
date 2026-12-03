import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { NewContent } from "@/components/cms/content-workspace";
import { contentDefinitions, isFieldType } from "@/lib/cms/definitions";
import { toLibraryItem } from "@/lib/cms/library-item";
import { adminPath } from "@/lib/cms/public-paths";
import { isContentType, isSingleType } from "@/lib/cms/type-names";
import { listMedia } from "@/lib/server/media";
import { listProjectOptions } from "@/lib/server/project-admin";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Agregar contenido" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function NewContentPage({ params }: PageProps<"/admin/contenido/[type]/nuevo">) {
  const access = await requirePage("contenido.editar");
  const { type } = await params;
  if (!isContentType(type) || !isFieldType(type) || isSingleType(type)) notFound();

  const [media, projects] = await Promise.all([listMedia(access), listProjectOptions(access)]);
  const definition = contentDefinitions[type];

  return (
    <>
      <PageHeader title={`Agregar: ${definition.name.toLowerCase()}`}>
        <BackLink href={adminPath(type)}>Volver a {definition.plural.toLowerCase()}</BackLink>
      </PageHeader>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Puede guardarlo incompleto. No aparecerá en el sitio hasta que se revise y se publique.
      </p>
      {/* La clave evita mezclar los datos si se pasa de un tipo a otro. */}
      <NewContent
        key={type}
        type={type}
        library={media.map(toLibraryItem)}
        projects={projects}
        canUpload={access.permissions.has("archivos.gestionar")}
      />
    </>
  );
}
