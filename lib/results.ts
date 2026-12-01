import path from "node:path";

import { z } from "zod";

import { getProject } from "@/content/projects";

import { assertPublicFile, baseFields, cachedInProduction, readContentFile, readContentFolder } from "./content-files";

// Comparaciones de facturas de content/resultados/*.md. Guía de edición: content/resultados/_LEEME.md
// Los porcentajes siempre se calculan con las facturas; no se escriben a mano.

const DAY = 24 * 60 * 60 * 1000;
/** Los promedios se muestran cada 30 días, porque los períodos no siempre duran lo mismo. */
const BASE_DAYS = 30;
const MAX_PERIOD_DAYS = 70;
const MAX_LENGTH_GAP = 7;
const MAX_SEASON_GAP = 20;
const YEAR_DAYS = 365.25;

const text = z.string().min(1);

const billSchema = z.strictObject({
  desde: z.iso.date(),
  hasta: z.iso.date(),
  /** Energía tomada de la red, en kWh. */
  kwh: z.number().nonnegative(),
  /** Valor del servicio de energía, en pesos. */
  valor: z.number().nonnegative(),
});

export type Bill = z.infer<typeof billSchema>;

const time = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Días del período, contando el primero y el último. */
export function billDays({ desde, hasta }: Pick<Bill, "desde" | "hasta">) {
  return Math.round((time(hasta) - time(desde)) / DAY) + 1;
}

const resultSchema = z
  .strictObject({
    ...baseFields,
    titulo: text,
    /** Ficha del proyecto en content/projects.ts. */
    proyecto: z
      .string()
      .refine((slug) => getProject(slug) !== undefined, "no existe un proyecto con ese nombre")
      .optional(),
    autorizacion_cliente: z.boolean(),
    /** Día en que el sistema empezó a operar. */
    inicio_operacion: z.iso.date(),
    comparaciones: z.array(z.strictObject({ antes: billSchema, despues: billSchema })).min(1),
    soportes: z
      .array(
        z.strictObject({
          archivo: z
            .string()
            .regex(/^\/media\/resultados\/.+\.(webp|jpe?g|png)$/, "debe ser una imagen de /media/resultados/"),
          descripcion: text,
        }),
      )
      .default([]),
  })
  .superRefine((result, ctx) => {
    const issue = (at: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path: at, message });

    if (result.publicado && !result.autorizacion_cliente) {
      issue(["autorizacion_cliente"], "para publicar el caso, primero obtenga la autorización escrita del cliente");
    }

    result.comparaciones.forEach(({ antes, despues }, i) => {
      for (const [name, bill] of Object.entries({ antes, despues })) {
        const days = billDays(bill);
        if (days < 1 || days > MAX_PERIOD_DAYS) {
          issue(["comparaciones", i, name], `el período debe durar entre 1 y ${MAX_PERIOD_DAYS} días; revise las fechas`);
        }
      }
      if (antes.kwh === 0 || antes.valor === 0) {
        issue(["comparaciones", i, "antes"], "los kWh y el valor deben ser mayores que 0");
      }
      if (antes.hasta >= result.inicio_operacion) {
        issue(["comparaciones", i, "antes"], "el período debe terminar antes de inicio_operacion");
      }
      if (despues.desde < result.inicio_operacion) {
        issue(["comparaciones", i, "despues"], "el período debe empezar desde inicio_operacion o después");
      }
      if (Math.abs(billDays(antes) - billDays(despues)) > MAX_LENGTH_GAP) {
        issue(["comparaciones", i], `la duración de los dos períodos no puede diferir en más de ${MAX_LENGTH_GAP} días`);
      }
      const gap = (time(despues.desde) - time(antes.desde)) / DAY;
      const years = Math.max(1, Math.round(gap / YEAR_DAYS));
      if (Math.abs(gap - years * YEAR_DAYS) > MAX_SEASON_GAP) {
        issue(["comparaciones", i], "los dos períodos deben ser de la misma época, en años distintos");
      }
    });

    for (const side of ["antes", "despues"] as const) {
      const bills = result.comparaciones.map((c) => c[side]).sort((a, b) => a.desde.localeCompare(b.desde));
      if (bills.some((bill, i) => i > 0 && bill.desde <= bills[i - 1].hasta)) {
        issue(["comparaciones"], `hay facturas repetidas o con fechas que se cruzan en "${side}"`);
      }
    }
  });

type ResultMeta = z.infer<typeof resultSchema>;

/** Promedio cada 30 días, antes y después, y su cambio en porcentaje (negativo si bajó). */
export type Comparison = { before: number; after: number; change: number };

export type Result = ResultMeta & {
  slug: string;
  body: string;
  /** Caso ficticio para ver el diseño; nunca sale en producción. */
  example: boolean;
  energy: Comparison;
  cost: Comparison;
};

function compare(pairs: ResultMeta["comparaciones"], field: "kwh" | "valor"): Comparison {
  const average = (side: "antes" | "despues") => {
    const bills = pairs.map((pair) => pair[side]);
    const total = bills.reduce((sum, bill) => sum + bill[field], 0);
    const days = bills.reduce((sum, bill) => sum + billDays(bill), 0);
    return (total / days) * BASE_DAYS;
  };
  const before = average("antes");
  const after = average("despues");
  return { before, after, change: ((after - before) / before) * 100 };
}

function toResult({ slug, meta, body }: { slug: string; meta: ResultMeta; body: string }, example: boolean): Result {
  for (const image of meta.soportes) assertPublicFile(image.archivo);
  return {
    ...meta,
    slug,
    body,
    example,
    energy: compare(meta.comparaciones, "kwh"),
    cost: compare(meta.comparaciones, "valor"),
  };
}

/**
 * Casos publicados, en orden. Si no hay ninguno, en desarrollo se muestra el
 * ejemplo ficticio para ver el diseño; en producción la lista queda vacía y
 * la sección no aparece.
 */
export const getResults = cachedInProduction((): Result[] => {
  const options = {
    dir: path.join(process.cwd(), "content", "resultados"),
    folder: "content/resultados",
    schema: resultSchema,
  };
  const results = readContentFolder(options).map((file) => toResult(file, false));
  if (results.length > 0 || process.env.NODE_ENV !== "development") return results;
  return [toResult(readContentFile(options, "_00-ejemplo.md"), true)];
});

const number = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const formatKwh = (value: number) => `${number.format(value)}\u00a0kWh`;
export const formatCop = (value: number) => `$\u00a0${number.format(value)}`;
export const formatPeriod = ({ desde, hasta }: Pick<Bill, "desde" | "hasta">) =>
  `${shortDate.format(time(desde))} – ${shortDate.format(time(hasta))}`;

/** "72,5 % menos", "3 % más" o "Sin cambio". */
export function formatChange(change: number) {
  const rounded = Math.round(change * 10) / 10;
  if (rounded === 0) return { value: "Sin cambio", direction: "" };
  return { value: `${decimal.format(Math.abs(rounded))}\u00a0%`, direction: rounded < 0 ? "menos" : "más" };
}
