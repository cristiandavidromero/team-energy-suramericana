import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MotionProvider } from "@/components/motion/motion-provider";
import { ProjectView } from "@/components/projects/project-view";
import { ServiceError } from "@/lib/server/errors";
import { getProjectPreview } from "@/lib/server/project-admin";
import { getSection } from "@/lib/server/site-content";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = {
  title: "Vista previa",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

// Es privada: espera a comprobar la sesión y nunca se guarda en caché.
export const instant = false;

type Props = PageProps<"/vista-previa/proyectos/[id]/[revision]">;

export default function PreviewPage({ params }: Props) {
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

/** El proyecto con el diseño del sitio. Solo la ve el equipo con permiso. */
async function Preview({ params }: Pick<Props, "params">) {
  const access = await requirePage("contenido.ver");
  const { id, revision } = await params;
  const preview = await getProjectPreview(access, id, revision).catch((error: unknown) => {
    if (error instanceof ServiceError && error.code === "no_encontrado") return undefined;
    throw error;
  });
  if (!preview) notFound();
  const [company, solutions] = await Promise.all([getSection("empresa"), getSection("pagina_soluciones")]);

  return (
    <MotionProvider>
      <p role="note" className="bg-sun-500 px-5 py-3 text-center font-medium text-navy-950">
        Vista previa de la versión {preview.number}. El público no puede ver esta página.
        {preview.missingPower && " Falta escribir la potencia; por ahora se ve en 0."}
      </p>
      <SiteHeader company={company} />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        <ProjectView project={preview.project} />
      </main>
      <SiteFooter company={company} services={solutions.lineas} />
    </MotionProvider>
  );
}
