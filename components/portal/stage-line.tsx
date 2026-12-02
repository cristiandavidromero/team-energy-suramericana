import { formatDay } from "@/lib/portal/format-day";
import { stageStatus, stageStatusLabel, type Stage } from "@/lib/portal/schedule";
import { cn } from "@/lib/utils";

/** "Del 1 de enero de 2026 al 5 de enero de 2026", con las fechas que haya. */
function period(start: string, end: string) {
  if (start && end) return `Del ${formatDay(start)} al ${formatDay(end)}`;
  if (start) return `Desde el ${formatDay(start)}`;
  return end ? `Hasta el ${formatDay(end)}` : "Sin definir";
}

/**
 * Etapas del proyecto unidas por una línea que se energiza con el avance real.
 * `detailed`: agrega el peso y las fechas.
 */
export function StageLine({ stages, detailed = false }: { stages: Stage[]; detailed?: boolean }) {
  return (
    <ol>
      {stages.map((stage, index) => {
        const status = stageStatus(stage);
        return (
          <li key={stage.id} className="relative pb-7 pl-9 last:pb-0">
            {index < stages.length - 1 && (
              <span aria-hidden className="absolute top-2 bottom-[-0.5rem] left-[0.4375rem] w-0.5 bg-white/15">
                <span className="block w-full bg-sun-500" style={{ height: `${stage.progress}%` }} />
              </span>
            )}
            <span
              aria-hidden
              className={cn(
                "absolute top-1 left-0 size-4 rounded-full border-2 bg-background",
                status === "pendiente" ? "border-white/35" : "border-sun-500",
                status === "terminada" && "bg-sun-500",
              )}
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className={cn("font-medium", detailed && "text-title")}>{stage.name}</p>
              <p className="text-sm text-muted-foreground">
                {stageStatusLabel[status]}
                {status === "en_curso" && <span className="font-mono text-sun-300"> {stage.progress} %</span>}
              </p>
            </div>
            {detailed && (
              <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="text-muted-foreground">Previsto</dt>
                <dd>{period(stage.plannedStart, stage.plannedEnd)}</dd>
                <dt className="text-muted-foreground">Real</dt>
                <dd>{period(stage.actualStart, stage.actualEnd)}</dd>
                <dt className="text-muted-foreground">Peso en el avance total</dt>
                <dd className="font-mono">{stage.weight} %</dd>
              </dl>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Avance total, calculado con el peso y el avance de cada etapa. */
export function ProjectProgress({ progress }: { progress: number }) {
  return (
    <div>
      <p className="flex items-baseline gap-2">
        <span
          data-numeric
          className="font-heading text-[clamp(3rem,2rem+4vw,5rem)] leading-none font-extrabold tracking-[-0.03em] text-sun-500 [font-stretch:115%]"
        >
          {progress}
        </span>
        <span className="font-mono text-xl text-muted-foreground">%</span>
      </p>
      <p className="mt-2 text-muted-foreground">Avance del proyecto</p>
    </div>
  );
}
