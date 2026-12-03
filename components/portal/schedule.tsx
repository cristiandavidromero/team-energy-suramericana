import type { ClientView } from "@/lib/server/private-projects";

import { PhaseSummary } from "./phase-summary";
import { ScheduleChart, ScheduleSummary } from "./schedule-chart";
import { ProjectProgress, StageLine } from "./stage-line";

/** Cronograma completo: avance, resumen por estado, barras y actividades por fase. */
export function Schedule({ stages, progress, today }: Pick<ClientView, "stages" | "progress" | "today">) {
  if (stages.length === 0) return <p className="text-muted-foreground">El cronograma todavía no está disponible.</p>;
  return (
    <div className="flex flex-col gap-12">
      {progress !== undefined && (
        <div>
          <ProjectProgress progress={progress} />
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Es la suma del peso de cada actividad por su avance, sin redondear hacia arriba.
          </p>
        </div>
      )}
      <ScheduleSummary stages={stages} today={today} />
      <PhaseSummary stages={stages} />
      <ScheduleChart stages={stages} today={today} />
      <div className="max-w-3xl">
        <StageLine stages={stages} today={today} detailed />
      </div>
    </div>
  );
}
