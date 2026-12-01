import path from "node:path";

import { z } from "zod";

import { billTime, checkBillPairs, compareBills, type Bill, type Comparison } from "./bill-comparison";
import { assertPublicFile, baseFields, cachedInProduction, readContentFile, readContentFolder } from "./content-files";

export { billDays, type Bill, type Comparison } from "./bill-comparison";

// Comparaciones de facturas de content/resultados/*.md. Guía de edición: content/resultados/_LEEME.md
// Los porcentajes siempre se calculan con las facturas; no se escriben a mano.

const text = z.string().min(1);

const billSchema = z.strictObject({
  desde: z.iso.date(),
  hasta: z.iso.date(),
  /** Energía tomada de la red, en kWh. */
  kwh: z.number().nonnegative(),
  /** Valor del servicio de energía, en pesos. */
  valor: z.number().nonnegative(),
});

const resultSchema = z
  .strictObject({
    ...baseFields,
    titulo: text,
    /** Dirección de un proyecto. Solo se enlaza si está publicado. */
    proyecto: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use la dirección del proyecto, por ejemplo hotel-villamizar")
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

    for (const { path: at, message } of checkBillPairs(result.comparaciones, result.inicio_operacion)) issue(at, message);
  });

type ResultMeta = z.infer<typeof resultSchema>;

export type Result = Omit<ResultMeta, "publicado" | "autorizacion_cliente"> & {
  slug: string;
  body: string;
  /** Caso ficticio para ver el diseño; nunca sale en producción. */
  example: boolean;
  energy: Comparison;
  cost: Comparison;
};

/** Agrega los promedios y los porcentajes, que se calculan con las facturas. */
export function buildResult(result: Omit<Result, "example" | "energy" | "cost">, example: boolean): Result {
  return {
    ...result,
    example,
    energy: compareBills(result.comparaciones, "kwh"),
    cost: compareBills(result.comparaciones, "valor"),
  };
}

function fromFile({ slug, meta, body }: { slug: string; meta: ResultMeta; body: string }, example: boolean): Result {
  for (const image of meta.soportes) assertPublicFile(image.archivo);
  const { titulo, proyecto, inicio_operacion, comparaciones, soportes, revisado } = meta;
  return buildResult({ slug, body, titulo, proyecto, inicio_operacion, comparaciones, soportes, revisado }, example);
}

/**
 * Casos de los archivos. Las páginas usan `getResults` de
 * lib/server/site-collections.ts. Si no hay ninguno, en desarrollo se muestra el
 * ejemplo ficticio para ver el diseño; en producción la lista queda vacía y
 * la sección no aparece.
 */
export const getFileResults = cachedInProduction((): Result[] => {
  const options = {
    dir: path.join(process.cwd(), "content", "resultados"),
    folder: "content/resultados",
    schema: resultSchema,
  };
  const results = readContentFolder(options).map((file) => fromFile(file, false));
  if (results.length > 0 || process.env.NODE_ENV !== "development") return results;
  return [fromFile(readContentFile(options, "_00-ejemplo.md"), true)];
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
  `${shortDate.format(billTime(desde))} – ${shortDate.format(billTime(hasta))}`;

/** "72,5 % menos", "3 % más" o "Sin cambio". */
export function formatChange(change: number) {
  const rounded = Math.round(change * 10) / 10;
  if (rounded === 0) return { value: "Sin cambio", direction: "" };
  return { value: `${decimal.format(Math.abs(rounded))}\u00a0%`, direction: rounded < 0 ? "menos" : "más" };
}
