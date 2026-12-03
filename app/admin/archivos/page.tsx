import type { Metadata } from "next";

import { PageHeader } from "@/components/admin/page-parts";
import { MediaLibrary } from "@/components/cms/media-library";
import { toLibraryItem } from "@/lib/cms/library-item";
import { listMedia } from "@/lib/server/media";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Fotos y videos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function MediaPage() {
  const access = await requirePage("contenido.ver");
  const items = (await listMedia(access)).map(toLibraryItem);

  return (
    <>
      <PageHeader
        title="Fotos y videos"
        description={
          <>
            Archivos públicos del sitio. <strong className="text-foreground">No suba documentos de clientes</strong>,
            facturas ni información privada.
          </>
        }
      />
      <MediaLibrary items={items} canManage={access.permissions.has("archivos.gestionar")} />
    </>
  );
}
