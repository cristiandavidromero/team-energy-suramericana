import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ManagedHeader } from "@/components/clients/managed-nav";
import { ScheduleEditor } from "@/components/clients/schedule-editor";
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
        El cliente ve las fases, las actividades, las barras y el avance de lo que esté guardado.
      </p>
      <ScheduleEditor key={project.id} project={project} today={today} />
    </>
  );
}
