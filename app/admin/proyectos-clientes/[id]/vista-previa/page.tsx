import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ManagedHeader } from "@/components/clients/managed-nav";
import { ProjectHome } from "@/components/portal/project-home";
import { kindNote, Records } from "@/components/portal/records";
import { Schedule } from "@/components/portal/schedule";
import { recordKinds } from "@/lib/portal/kinds";
import { kindSlug } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getManagerPreview } from "@/lib/server/managed-projects";
import { getManagerGeneration } from "@/lib/server/monitoring";
import { GenerationView } from "@/components/monitoring/generation-view";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Vista previa del cliente" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

/** Usa los mismos datos y componentes del portal, en una sola página. */
export default async function ManagerPreviewPage({
  params,
}: PageProps<"/admin/proyectos-clientes/[id]/vista-previa">) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id } = await params;
  const [view, generation] = await Promise.all([
    getManagerPreview(access, id).catch(undefinedIfMissing),
    getManagerGeneration(access, id).catch(() => []),
  ]);
  if (!view) notFound();

  return (
    <>
      <ManagedHeader project={view} title="Vista previa" section="vista-previa" />
      <p role="note" className="mt-8 mb-14 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
        Esto es lo que el cliente puede ver cuando el proyecto está visible. En su portal, cada módulo es una página. Si
        usted abre archivos desde aquí, la entrega queda registrada a su nombre. Los pagos y el soporte no aparecen aquí.
      </p>
      <ProjectHome view={view} headingLevel="h2" hrefFor={(section) => `#${section}`} generation={generation.length > 0} />
      {generation.length > 0 && (
        <PreviewSection id="generacion" title="Mi generación">
          <GenerationView sources={generation} headingLevel="h3" />
        </PreviewSection>
      )}
      <PreviewSection id="cronograma" title="Cronograma">
        <Schedule stages={view.stages} progress={view.progress} today={view.today} />
      </PreviewSection>
      {recordKinds.map((kind) => (
        <PreviewSection key={kind} id={kindSlug[kind]} title={recordTypes[kind].plural} note={kindNote[kind]}>
          <Records kind={kind} records={view.records} today={view.today} headingLevel="h3" />
        </PreviewSection>
      ))}
    </>
  );
}

type PreviewSectionProps = { id: string; title: string; note?: string; children: React.ReactNode };

function PreviewSection({ id, title, note, children }: PreviewSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="mt-20 scroll-mt-8 border-t border-border pt-10">
      <h2 id={`${id}-titulo`} className="mb-8 text-headline">
        {title}
      </h2>
      {note && <p className="mb-8 max-w-2xl text-muted-foreground">{note}</p>}
      {children}
    </section>
  );
}
