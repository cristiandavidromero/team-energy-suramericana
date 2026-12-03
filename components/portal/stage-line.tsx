import { formatDay } from "@/lib/portal/format-day";
import { groupByPhase, responsibleLabel, stageStatus, stageStatusLabel, type Stage } from "@/lib/portal/schedule";
import { cn } from "@/lib/utils";

/** "Del 1 de enero de 2026 al 5 de enero de 2026", con las fechas que haya. */
function period(start: string, end: string) {
  if (start && end) return `Del ${formatDay(start)} al ${formatDay(end)}`;
  if (start) return `Desde el ${formatDay(start)}`;
  return end ? `Hasta el ${formatDay(end)}` : "Sin definir";
}

type StageLineProps = {
  stages: Stage[];
  /** Hoy en Colombia, para saber qué está atrasado. */
  today: string;
  /** Agrega el responsable, las fechas y el peso. */
  detailed?: boolean;
};

/**
 * Actividades del proyecto unidas por una línea que se energiza con el avance
 * real. Con fases, en la vista corta se muestra el avance de cada fase.
 */
export function StageLine({ stages, today, detailed = false }: StageLineProps) {
  const groups = groupByPhase(stages);
  const phased = groups.some((group) => group.phase);

  if (!detailed && phased) {
    // Vista corta: una línea por fase, con cuántas actividades se completaron.
    const items = groups.map((group, index) => {
      const done = group.stages.filter((stage) => stage.progress === 100).length;
      const progress = Math.floor(group.stages.reduce((sum, stage) => sum + stage.progress, 0) / group.stages.length);
      const late = group.stages.some((stage) => stageStatus(stage, today) === "atrasado");
      return {
        key: `${group.phase}-${index}`,
        name: group.phase || "Otras actividades",
        progress,
        status: done === group.stages.length ? "completado" : late ? "atrasado" : progress > 0 ? "en_proceso" : "sin_empezar",
        detail: `${done} de ${group.stages.length} actividades`,
      } as const;
    });
    return <Line items={items} />;
  }

  return (
    <div className="flex flex-col gap-10">
      {groups.map((group, index) => (
        <section key={`${group.phase}-${index}`} aria-label={group.phase || "Actividades"}>
          {group.phase && <h3 className="mb-5 font-heading text-lg font-semibold text-sun-300">{group.phase}</h3>}
          <Line
            items={group.stages.map((stage) => ({
              key: stage.id || stage.name,
              name: stage.name,
              progress: stage.progress,
              status: stageStatus(stage, today),
              facts: detailed
                ? [
                    ...(stage.responsible ? [["Responsable", responsibleLabel[stage.responsible]] as const] : []),
                    ["Previsto", period(stage.plannedStart, stage.plannedEnd)] as const,
                    ["Real", period(stage.actualStart, stage.actualEnd)] as const,
                  ]
                : undefined,
            }))}
            large={detailed}
          />
        </section>
      ))}
    </div>
  );
}

type LineItem = {
  key: string;
  name: string;
  progress: number;
  status: ReturnType<typeof stageStatus>;
  detail?: string;
  facts?: readonly (readonly [string, string])[];
};

function Line({ items, large = false }: { items: LineItem[]; large?: boolean }) {
  return (
    <ol>
      {items.map((item, index) => (
        <li key={item.key} className="relative pb-7 pl-9 last:pb-0">
          {index < items.length - 1 && (
            <span aria-hidden className="absolute top-2 bottom-[-0.5rem] left-[0.4375rem] w-0.5 bg-white/15">
              <span className="block w-full bg-sun-500" style={{ height: `${item.progress}%` }} />
            </span>
          )}
          <span
            aria-hidden
            className={cn(
              "absolute top-1 left-0 size-4 rounded-full border-2 bg-background",
              item.status === "sin_empezar" ? "border-white/35" : "border-sun-500",
              item.status === "completado" && "bg-sun-500",
              item.status === "atrasado" && "border-destructive",
            )}
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <p className={cn("font-medium", large && "text-lg")}>{item.name}</p>
            <p className={cn("text-sm text-muted-foreground", item.status === "atrasado" && "text-destructive")}>
              {stageStatusLabel[item.status]}
              {item.status !== "completado" && item.progress > 0 && (
                <span className="font-mono text-sun-300"> {item.progress} %</span>
              )}
            </p>
          </div>
          {item.detail && <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>}
          {item.facts && (
            <dl className="mt-3 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
              {item.facts.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Avance total, calculado con el peso y el avance de cada actividad. */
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
