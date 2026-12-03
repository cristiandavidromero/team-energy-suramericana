import { groupByPhase, overallProgress, totalWeight, type Stage } from "@/lib/portal/schedule";
import { cn } from "@/lib/utils";

// Resumen por fase: cuántas actividades tiene, cuántas se completaron, su
// avance y cuánto pesa en el avance total. Sirve en el panel (mientras se
// edita) y en el portal; no usa nada del servidor ni del navegador.

type PhaseRow = {
  phase: string;
  activities: number;
  completed: number;
  /** Avance de la fase: promedio de sus actividades según su peso (o simple, si no tienen peso). */
  progress: number;
  weight: number;
};

function phaseRows(stages: readonly Stage[]): PhaseRow[] {
  return groupByPhase(stages).map((group) => {
    const weight = totalWeight(group.stages);
    const progress = weight
      ? group.stages.reduce((sum, stage) => sum + stage.weight * stage.progress, 0) / weight
      : group.stages.reduce((sum, stage) => sum + stage.progress, 0) / group.stages.length;
    return {
      phase: group.phase || "Sin fase",
      activities: group.stages.length,
      completed: group.stages.filter((stage) => stage.progress === 100).length,
      progress: Math.floor(progress),
      weight,
    };
  });
}

/** Tabla con cada fase y el total del proyecto. */
export function PhaseSummary({ stages, className }: { stages: Stage[]; className?: string }) {
  const rows = phaseRows(stages);
  const weight = totalWeight(stages);
  const valid = !Number.isNaN(weight);
  const progress = valid ? overallProgress(stages) : undefined;
  const completed = stages.filter((stage) => stage.progress === 100).length;

  return (
    <div className={cn("overflow-x-auto rounded-lg border border-border bg-card", className)} aria-live="polite">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <caption className="sr-only">Avance por fase</caption>
        <thead className="bg-white/[0.04] text-[0.8125rem] text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Fase
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Actividades
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Completadas
            </th>
            <th scope="col" className="w-[30%] px-4 py-3 font-medium">
              Avance de la fase
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Peso
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={`${row.phase}-${index}`}>
              <th scope="row" className="px-4 py-3 text-left font-medium">
                {row.phase}
              </th>
              <td className="px-4 py-3 text-right font-mono">{row.activities}</td>
              <td className="px-4 py-3 text-right font-mono">
                {row.completed}
                <span className="text-muted-foreground"> de {row.activities}</span>
              </td>
              <td className="px-4 py-3">
                <Meter value={Number.isNaN(row.progress) ? 0 : row.progress} />
              </td>
              <td className="px-4 py-3 text-right font-mono">{Number.isNaN(row.weight) ? "—" : `${row.weight} %`}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-border bg-white/[0.04]">
          <tr>
            <th scope="row" className="px-4 py-3 text-left font-semibold">
              Proyecto
            </th>
            <td className="px-4 py-3 text-right font-mono font-semibold">{stages.length}</td>
            <td className="px-4 py-3 text-right font-mono font-semibold">
              {completed}
              <span className="font-normal text-muted-foreground"> de {stages.length}</span>
            </td>
            <td className="px-4 py-3">
              {progress === undefined ? (
                <span className="text-muted-foreground">Cuando los pesos sumen 100 %</span>
              ) : (
                <Meter value={progress} strong />
              )}
            </td>
            <td
              className={cn(
                "px-4 py-3 text-right font-mono font-semibold",
                valid && weight !== 100 && "text-sun-300",
              )}
            >
              {valid ? `${weight} %` : "Revise"}
            </td>
          </tr>
        </tfoot>
      </table>
      {valid && weight !== 100 && (
        <p className="border-t border-border px-4 py-2.5 text-sm text-sun-300">
          {weight < 100 ? `Falta ${100 - weight} %` : `Sobra ${weight - 100} %`} de peso para calcular el avance total.
        </p>
      )}
    </div>
  );
}

function Meter({ value, strong = false }: { value: number; strong?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full rounded-full bg-sun-500" style={{ width: `${value}%` }} />
      </span>
      <span className={cn("w-12 text-right font-mono", strong && "font-semibold text-sun-300")}>{value} %</span>
    </div>
  );
}
