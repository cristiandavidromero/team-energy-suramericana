import { formatDay } from "@/lib/portal/format-day";
import {
  daysBetween,
  groupByPhase,
  overallProgress,
  responsibleLabel,
  stageStatus,
  stageStatusLabel,
  statusCounts,
  type Stage,
  type StageStatus,
} from "@/lib/portal/schedule";
import { cn } from "@/lib/utils";

// Diagrama de barras del cronograma (como la hoja «Cronograma» de la plantilla
// de la empresa) y el resumen por estado (como su hoja «Configuración»).

export const statusColor: Record<StageStatus, string> = {
  sin_empezar: "bg-white/30",
  en_proceso: "bg-sun-500",
  completado: "bg-[#3ccf7a]",
  atrasado: "bg-destructive",
};

/** Cuántas actividades hay en cada estado y el avance total. */
export function ScheduleSummary({ stages, today }: { stages: Stage[]; today: string }) {
  const counts = statusCounts(stages, today);
  const progress = overallProgress(stages);
  const items: { label: string; value: string | number; status?: StageStatus }[] = [
    { label: "Actividades", value: stages.length },
    ...(["sin_empezar", "en_proceso", "completado", "atrasado"] as const).map((status) => ({
      label: stageStatusLabel[status],
      value: counts[status],
      status,
    })),
    { label: "Avance total", value: progress === undefined ? "—" : `${progress} %` },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => (
        <div key={item.label} className="bg-card px-4 py-3.5">
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            {item.status && <span aria-hidden className={cn("size-2 rounded-full", statusColor[item.status])} />}
            {item.label}
          </dt>
          <dd className="mt-1 font-mono text-xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Una barra por actividad, entre su inicio y su fin previstos, agrupadas por
 * fase. La parte rellena es el avance; la línea ámbar es hoy.
 */
export function ScheduleChart({ stages, today }: { stages: Stage[]; today: string }) {
  const dated = stages.filter((stage) => stage.plannedStart && stage.plannedEnd);
  if (dated.length === 0) {
    return <p className="text-muted-foreground">Las barras aparecen cuando las actividades tengan fechas previstas.</p>;
  }
  const first = dated.reduce((min, stage) => (stage.plannedStart < min ? stage.plannedStart : min), dated[0].plannedStart);
  const last = dated.reduce((max, stage) => (stage.plannedEnd > max ? stage.plannedEnd : max), dated[0].plannedEnd);
  const span = daysBetween(first, last);
  const at = (date: string) => ((daysBetween(first, date) - 1) / span) * 100;
  const todayInside = today >= first && today <= last;

  return (
    <figure className="overflow-x-auto rounded-lg border border-border bg-card">
      <figcaption className="sr-only">
        Cronograma del {formatDay(first)} al {formatDay(last)}: {span} días.
      </figcaption>
      <div className="min-w-[44rem]">
        <div className="grid grid-cols-[minmax(12rem,18rem)_1fr] border-b border-border text-xs text-muted-foreground">
          <p className="px-4 py-3">Actividad</p>
          <div className="relative px-4 py-3">
            <span>{formatDay(first)}</span>
            <span className="absolute right-4">{formatDay(last)}</span>
          </div>
        </div>
        {groupByPhase(stages).map((group, groupIndex) => (
          <div key={`${group.phase}-${groupIndex}`}>
            {group.phase && (
              <p className="border-b border-border bg-white/[0.03] px-4 py-2 text-sm font-medium text-sun-300">
                {group.phase}
              </p>
            )}
            <ul>
              {group.stages.map((stage) => {
                const status = stageStatus(stage, today);
                const hasDates = stage.plannedStart && stage.plannedEnd;
                return (
                  <li
                    key={stage.id || stage.name}
                    className="grid grid-cols-[minmax(12rem,18rem)_1fr] border-b border-border last:border-b-0"
                  >
                    <div className="min-w-0 px-4 py-2.5">
                      <p className="truncate text-sm" title={stage.name}>
                        {stage.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stage.responsible ? `${responsibleLabel[stage.responsible]}. ` : ""}
                        {stageStatusLabel[status]}
                        {status !== "completado" && stage.progress > 0 ? `, ${stage.progress} %` : ""}
                      </p>
                    </div>
                    <div className="relative my-2 mr-4">
                      {todayInside && (
                        <span
                          aria-hidden
                          className="absolute inset-y-[-0.5rem] w-px bg-sun-500/70"
                          style={{ left: `${at(today)}%` }}
                        />
                      )}
                      {hasDates ? (
                        <span
                          className="absolute top-1/2 h-4 -translate-y-1/2 overflow-hidden rounded-sm bg-white/10"
                          style={{
                            left: `${at(stage.plannedStart)}%`,
                            width: `max(0.375rem, ${(daysBetween(stage.plannedStart, stage.plannedEnd) / span) * 100}%)`,
                          }}
                          title={`Del ${formatDay(stage.plannedStart)} al ${formatDay(stage.plannedEnd)}`}
                        >
                          <span
                            className={cn("block h-full", statusColor[status])}
                            style={{
                              width:
                                status === "sin_empezar" || (status === "atrasado" && stage.progress === 0)
                                  ? "100%"
                                  : `${Math.max(stage.progress, 6)}%`,
                            }}
                          />
                        </span>
                      ) : (
                        <span className="absolute top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                          Sin fechas
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {todayInside && (
        <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <span aria-hidden className="mr-2 inline-block h-3 w-px bg-sun-500 align-middle" />
          Hoy, {formatDay(today)}
        </p>
      )}
    </figure>
  );
}
