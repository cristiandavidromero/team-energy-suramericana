import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Panel } from "@/components/admin/page-parts";
import { ManagedHeader } from "@/components/clients/managed-nav";
import { ScheduleEditor } from "@/components/clients/schedule-editor";
import { PhaseSummary } from "@/components/portal/phase-summary";
import { ScheduleChart, ScheduleSummary } from "@/components/portal/schedule-chart";
import { todayInBogota } from "@/lib/portal/format-day";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getManagedProject } from "@/lib/server/managed-projects";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Cronograma" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function SchedulePage({ params }: PageProps<"/admin/proyectos-clientes/[id]/cronograma">) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id } = await params;
  const project = await getManagedProject(access, id).catch(undefinedIfMissing);
  if (!project) notFound();
  const today = todayInBogota();

  return (
    <>
      <ManagedHeader project={project} title="Cronograma" section="cronograma" />
      <p className="mt-8 max-w-3xl border-l-2 border-sun-500 pl-4 text-lead">
        El cliente ve las fases, las actividades, las barras y el avance. El avance total aparece cuando los pesos suman
        100 %.
      </p>
      {project.stages.length > 0 && (
        <Panel id="resumen" title="Cómo va" description="Con lo último que se guardó.">
          <div className="mt-6 flex flex-col gap-6">
            <ScheduleSummary stages={project.stages} today={today} />
            <PhaseSummary stages={project.stages} />
            <ScheduleChart stages={project.stages} today={today} />
          </div>
        </Panel>
      )}
      <ScheduleEditor key={project.id} project={project} today={today} />
    </>
  );
}
