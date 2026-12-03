import { z } from "zod";

// Bitácora de obra (hoja «Bitácora» de la plantilla de la empresa). Los
// totales y rendimientos siempre se calculan; nadie los escribe.

const optionalNumber = (label: string, max: number, integer: boolean) =>
  z
    .union([z.literal(""), z.null(), z.coerce.number(`${label}: escriba un número.`)])
    .optional()
    .transform((value) => (value === "" || value === undefined || value === null ? null : value))
    .pipe(
      z
        .number(`${label}: escriba un número.`)
        .min(0, `${label}: mínimo 0.`)
        .max(max, `${label}: máximo ${max}.`)
        .refine((value) => !integer || Number.isInteger(value), `${label}: use números enteros.`)
        .nullable(),
    );

export const workLogSchema = z.object({
  day: z.iso.date("Escriba la fecha."),
  activity: z.string().trim().min(2, "Escriba la actividad.").max(160, "La actividad: use máximo 160 caracteres."),
  people: z.coerce
    .number("Nº personas: escriba un número.")
    .int("Nº personas: use números enteros.")
    .min(1, "Nº personas: mínimo 1.")
    .max(500, "Nº personas: máximo 500."),
  hoursPerPerson: z.coerce
    .number("Horas por persona: escriba un número.")
    .gt(0, "Horas por persona: más de 0.")
    .max(24, "Horas por persona: máximo 24.")
    .refine((value) => Number.isInteger(value * 10), "Horas por persona: use máximo un decimal."),
  modules: optionalNumber("Módulos instalados", 100_000, true),
  kwp: optionalNumber("Potencia instalada", 1_000_000, false),
  note: z.string().trim().max(500, "La nota: use máximo 500 caracteres.").default(""),
});

export type WorkLogInput = z.input<typeof workLogSchema>;

export type WorkLogEntry = {
  id: string;
  day: string;
  activity: string;
  people: number;
  hoursPerPerson: number;
  modules: number | null;
  kwp: number | null;
  note: string;
  author: string | null;
};

/** Horas-hombre, como «Total HH» de la plantilla. */
export const manHours = (entry: Pick<WorkLogEntry, "people" | "hoursPerPerson">) => entry.people * entry.hoursPerPerson;

/** Rendimientos de un día, como en la plantilla. `undefined` si falta el dato. */
export function dayRates(entry: WorkLogEntry) {
  const hh = manHours(entry);
  return {
    modulesPerHh: entry.modules === null ? undefined : entry.modules / hh,
    kwpPerHh: entry.kwp === null ? undefined : entry.kwp / hh,
    kwpPerPersonDay: entry.kwp === null ? undefined : entry.kwp / entry.people,
  };
}

/** Totales de la bitácora y rendimiento promedio (con los días que tienen el dato). */
export function totals(entries: readonly WorkLogEntry[]) {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const withModules = entries.filter((entry) => entry.modules !== null);
  const withKwp = entries.filter((entry) => entry.kwp !== null);
  const hhModules = sum(withModules.map(manHours));
  const hhKwp = sum(withKwp.map(manHours));
  const modules = sum(withModules.map((entry) => entry.modules!));
  const kwp = sum(withKwp.map((entry) => entry.kwp!));
  return {
    days: new Set(entries.map((entry) => entry.day)).size,
    hh: sum(entries.map(manHours)),
    modules: withModules.length ? modules : undefined,
    kwp: withKwp.length ? kwp : undefined,
    modulesPerHh: hhModules ? modules / hhModules : undefined,
    kwpPerHh: hhKwp ? kwp / hhKwp : undefined,
  };
}

/** Número con coma decimal, como se escribe en Colombia. */
export const formatNumber = (value: number, decimals = 2) =>
  new Intl.NumberFormat("es-CO", { maximumFractionDigits: decimals }).format(value);
