import type { Metadata } from "next";

import { PageHeader } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { NewProject } from "@/components/cms/new-project";
import { toLibraryItem } from "@/lib/cms/library-item";
import { listMedia } from "@/lib/server/media";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Nuevo proyecto" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function NewProjectPage() {
  const access = await requirePage("contenido.editar");
  const library = (await listMedia(access)).map(toLibraryItem);

  return (
    <>
      <PageHeader title="Nuevo proyecto">
        <BackLink href="/admin/proyectos">Volver a los proyectos</BackLink>
      </PageHeader>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Puede guardarlo incompleto. No aparecerá en el sitio hasta que se revise y se publique.
      </p>
      <NewProject library={library} canUpload={access.permissions.has("archivos.gestionar")} />
    </>
  );
}
