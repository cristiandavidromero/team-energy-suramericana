import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { ContentPreview } from "@/components/cms/content-preview";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MotionProvider } from "@/components/motion/motion-provider";
import { ProjectView } from "@/components/projects/project-view";
import { contentDefinitions, isFieldType } from "@/lib/cms/definitions";
import { isContentType } from "@/lib/cms/type-names";
import { getContentPreview } from "@/lib/server/content-preview";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getProjectPreview } from "@/lib/server/project-admin";
import { requirePage } from "@/lib/server/session";
import { getSiteFrame } from "@/lib/server/site-frame";

export const metadata: Metadata = {
  title: "Vista previa",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

// Es privada: espera a comprobar la sesión y nunca se guarda en caché.
export const instant = false;

type Props = PageProps<"/vista-previa/[type]/[id]/[revision]">;

export default function PreviewPage({ params }: Props) {
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

/** Un contenido con el diseño del sitio. Solo la ve el equipo con permiso. */
async function Preview({ params }: Pick<Props, "params">) {
  const access = await requirePage("contenido.ver");
  const { type, id, revision } = await params;
  if (!isContentType(type)) notFound();

  if (isFieldType(type)) {
    const preview = await getContentPreview(access, type, id, revision).catch(undefinedIfMissing);
    if (!preview) notFound();
    // Los datos de la empresa también se ven en el encabezado y el pie de página.
    const company = preview.item.type === "empresa" ? preview.item.data : undefined;
    return (
      <Frame name={contentDefinitions[type].name} number={preview.number} company={company}>
        <ContentPreview item={preview.item} />
      </Frame>
    );
  }

  const preview = await getProjectPreview(access, id, revision).catch(undefinedIfMissing);
  if (!preview) notFound();
  return (
    <Frame
      name="Proyecto"
      number={preview.number}
      note={preview.missingPower ? "Falta escribir la potencia; por ahora se ve en 0." : undefined}
    >
      <ProjectView project={preview.project} />
    </Frame>
  );
}

type FrameProps = {
  name: string;
  number: number;
  note?: string;
  company?: React.ComponentProps<typeof SiteHeader>["company"];
  children: React.ReactNode;
};

async function Frame({ name, number, note, company: draft, children }: FrameProps) {
  const frame = await getSiteFrame();
  const company = draft ?? frame.company;

  return (
    <MotionProvider>
      <p role="note" className="bg-sun-500 px-5 py-3 text-center font-medium text-navy-950">
        Vista previa de {name.toLowerCase()}, versión {number}. El público no puede ver esta página. {note}
      </p>
      <SiteHeader company={company} />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter company={company} services={frame.services} hasNews={frame.hasNews} />
    </MotionProvider>
  );
}
