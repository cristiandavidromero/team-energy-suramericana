import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { CmsNotice } from "@/components/cms/cms-notice";
import { EntryList } from "@/components/cms/entry-list";
import { buttonVariants } from "@/components/ui/button";
import { contentDefinitions, isFieldType } from "@/lib/cms/definitions";
import { adminPath } from "@/lib/cms/public-paths";
import { isContentType, isSingleType } from "@/lib/cms/type-names";
import { listEntries } from "@/lib/server/content";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Contenido" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ContentTypePage({ params }: PageProps<"/admin/contenido/[type]">) {
  const access = await requirePage("contenido.ver");
  const { type } = await params;
  if (!isContentType(type) || !isFieldType(type)) notFound();

  const entries = await listEntries(access, type);
  const definition = contentDefinitions[type];
  const single = isSingleType(type);
  // Una sección fija no necesita lista: abre directamente su editor.
  if (single && entries.length > 0) redirect(adminPath(type, entries[0].id));

  return (
    <>
      <PageHeader
        title={definition.plural}
        action={
          !single &&
          access.permissions.has("contenido.editar") && (
            <Link href={`${adminPath(type)}/nuevo`} className={buttonVariants({ size: "lg" })}>
              Agregar: {definition.name.toLowerCase()}
            </Link>
          )
        }
      >
        <BackLink href="/admin/contenido">Volver al contenido</BackLink>
      </PageHeader>
      <CmsNotice />
      {single ? (
        <p className="mt-10">
          Esta sección todavía no se ha importado. Pídale al equipo técnico que ejecute{" "}
          <code className="font-mono">npm run cms:importar</code>.
        </p>
      ) : (
        <>
          {type === "noticia" && (
            <p className="mt-8 text-muted-foreground">En el sitio, las noticias van de la más reciente a la más antigua.</p>
          )}
          <EntryList
            type={type}
            entries={entries}
            canPublish={access.permissions.has("contenido.publicar")}
            canDelete={access.permissions.has("contenido.eliminar")}
            sortable={type !== "noticia"}
          />
        </>
      )}
    </>
  );
}
