import { z } from "zod";

// Etapas y avance de un proyecto privado. El avance siempre se calcula: nadie
// escribe el porcentaje total.

export const MAX_STAGES = 60;

/** Quién hace cada actividad, como en la plantilla de cronograma de la empresa. */
export const responsibles = ["team_energy", "team_energy_cliente", "cliente"] as const;
export type Responsible = (typeof responsibles)[number];

export const responsibleLabel: Record<Responsible, string> = {
  team_energy: "Team Energy",
  team_energy_cliente: "Team Energy y cliente",
  cliente: "Cliente",
};

const day = z.union([z.literal(""), z.iso.date("Revise las fechas de las etapas.")]);
const percent = (label: string) =>
  z.number(`${label}: escriba un número.`).int(`${label}: use números enteros.`).min(0, `${label}: mínimo 0.`).max(100, `${label}: máximo 100.`);

export const stageSchema = z
  .strictObject({
    /** Vacío en una etapa nueva. */
    id: z.union([z.literal(""), z.uuid()]),
    name: z.string().trim().min(1, "Escriba el nombre de cada actividad.").max(120, "Use máximo 120 caracteres."),
    phase: z.string().trim().max(80, "La fase: use máximo 80 caracteres.").default(""),
    responsible: z.union([z.literal(""), z.enum(responsibles, "Elija el responsable de la lista.")]).default(""),
    weight: percent("Peso"),
    progress: percent("Avance"),
    plannedStart: day,
    plannedEnd: day,
    actualStart: day,
    actualEnd: day,
  })
  .superRefine((stage, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message: `${stage.name}: ${message}` });
    if (stage.plannedStart && stage.plannedEnd && stage.plannedEnd < stage.plannedStart) {
      issue("la fecha prevista de fin no puede ser antes del inicio.");
    }
    if (stage.actualStart && stage.actualEnd && stage.actualEnd < stage.actualStart) {
      issue("la fecha real de fin no puede ser antes del inicio.");
    }
    if (stage.progress > 0 && !stage.actualStart) issue("si ya tiene avance, escriba la fecha real de inicio.");
    if (stage.progress === 100 && !stage.actualEnd) issue("si llegó al 100 %, escriba la fecha real de fin.");
    if (stage.progress < 100 && stage.actualEnd) issue("si ya terminó, el avance debe ser 100 %.");
  });

export const stagesSchema = z
  .array(stageSchema)
  .max(MAX_STAGES, `Use máximo ${MAX_STAGES} actividades.`)
  .refine((stages) => {
    const ids = stages.flatMap(({ id }) => id || []);
    return new Set(ids).size === ids.length;
  }, "Hay una actividad repetida.");

export type Stage = z.infer<typeof stageSchema>;

type Weighted = Pick<Stage, "weight" | "progress">;

export function totalWeight(stages: readonly Pick<Stage, "weight">[]) {
  return stages.reduce((sum, { weight }) => sum + weight, 0);
}

/**
 * Suma de peso × avance, sin redondear hacia arriba: solo llega a 100 cuando
 * todo está terminado. `undefined` si los pesos no suman 100 %, porque el
 * resultado no sería correcto.
 */
export function overallProgress(stages: readonly Weighted[]): number | undefined {
  if (totalWeight(stages) !== 100) return undefined;
  return Math.floor(stages.reduce((sum, { weight, progress }) => sum + weight * progress, 0) / 100);
}

/**
 * Estado de una actividad, como en la plantilla de la empresa. Se calcula, nadie
 * lo escribe: «Atrasado» si pasó el fin previsto y no está completa.
 * `today`: hoy en Colombia (AAAA-MM-DD).
 */
export type StageStatus = "sin_empezar" | "en_proceso" | "completado" | "atrasado";

export function stageStatus(
  { progress, actualStart, plannedEnd }: Pick<Stage, "progress" | "actualStart" | "plannedEnd">,
  today: string,
): StageStatus {
  if (progress === 100) return "completado";
  if (plannedEnd && plannedEnd < today) return "atrasado";
  return actualStart || progress > 0 ? "en_proceso" : "sin_empezar";
}

export const stageStatusLabel: Record<StageStatus, string> = {
  sin_empezar: "Sin empezar",
  en_proceso: "En proceso",
  completado: "Completado",
  atrasado: "Atrasado",
};

/** Cuántas actividades hay en cada estado. */
export function statusCounts(stages: readonly Stage[], today: string) {
  const counts: Record<StageStatus, number> = { sin_empezar: 0, en_proceso: 0, completado: 0, atrasado: 0 };
  for (const stage of stages) counts[stageStatus(stage, today)] += 1;
  return counts;
}

/** Días entre dos fechas, contando las dos (como «Nº días» de la plantilla). */
export function daysBetween(start: string, end: string) {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
}

/** Fecha más `days` días (AAAA-MM-DD). */
export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Peso igual para cada actividad, como cuenta el avance la plantilla de la
 * empresa. Suma exactamente 100: las primeras reciben el punto que sobra.
 */
export function evenWeights(count: number): number[] {
  if (count === 0) return [];
  const base = Math.floor(100 / count);
  const extra = 100 - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < extra ? 1 : 0));
}

/** Agrupa las actividades seguidas que tienen la misma fase, en su orden. */
export function groupByPhase<T extends Pick<Stage, "phase">>(stages: readonly T[]) {
  const groups: { phase: string; stages: T[] }[] = [];
  for (const stage of stages) {
    const last = groups.at(-1);
    if (last && last.phase === stage.phase) last.stages.push(stage);
    else groups.push({ phase: stage.phase, stages: [stage] });
  }
  return groups;
}
