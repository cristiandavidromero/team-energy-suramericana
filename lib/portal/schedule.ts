import { z } from "zod";

// Etapas y avance de un proyecto privado. El avance siempre se calcula: nadie
// escribe el porcentaje total.

/**
 * Etapas iniciales del plan. No tienen peso: la empresa todavía no lo ha
 * definido (D10). Cada proyecto conserva sus propias etapas y pesos.
 */
export const initialStages = [
  "Ingeniería de detalle",
  "Suministro de materiales",
  "Instalación de módulos",
  "Instalación eléctrica",
  "Pruebas y puesta en marcha",
  "Legalización y cierre documental",
];

export const MAX_STAGES = 20;

const day = z.union([z.literal(""), z.iso.date("Revise las fechas de las etapas.")]);
const percent = (label: string) =>
  z.number(`${label}: escriba un número.`).int(`${label}: use números enteros.`).min(0, `${label}: mínimo 0.`).max(100, `${label}: máximo 100.`);

export const stageSchema = z
  .strictObject({
    /** Vacío en una etapa nueva. */
    id: z.union([z.literal(""), z.uuid()]),
    name: z.string().trim().min(1, "Escriba el nombre de cada etapa.").max(120, "Use máximo 120 caracteres."),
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
  .max(MAX_STAGES, `Use máximo ${MAX_STAGES} etapas.`)
  .refine((stages) => {
    const ids = stages.flatMap(({ id }) => id || []);
    return new Set(ids).size === ids.length;
  }, "Hay una etapa repetida.");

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

export type StageStatus = "pendiente" | "en_curso" | "terminada";

export function stageStatus({ progress, actualStart }: Pick<Stage, "progress" | "actualStart">): StageStatus {
  if (progress === 100) return "terminada";
  return actualStart || progress > 0 ? "en_curso" : "pendiente";
}

export const stageStatusLabel: Record<StageStatus, string> = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  terminada: "Terminada",
};
