import { z } from "zod";

import { markdownIssues, markdownPhotoIds, resolveMarkdown } from "./markdown";

// Campos del CMS. Cada tipo de contenido declara los suyos una sola vez, y de
// ahí salen la validación, el formulario y la lista de archivos que usa.

type Base = {
  label: string;
  help?: string;
  /** Dato interno: se queda vacío antes de llegar al sitio (ver `toPublic`). */
  private?: boolean;
};
type Optional = { optional?: boolean };

export type Field =
  | (Base & Optional & { kind: "text"; max: number; multiline?: boolean })
  /** Texto con formato Markdown. El sitio nunca interpreta HTML. */
  | (Base & Optional & { kind: "markdown"; max: number })
  | (Base & Optional & { kind: "number"; min: number; max: number; integer?: boolean; unit?: string })
  | (Base & Optional & { kind: "date" })
  | (Base & { kind: "flag" })
  | (Base & Optional & { kind: "choice"; options: Readonly<Record<string, string>> })
  | (Base & { kind: "choices"; options: Readonly<Record<string, string>> })
  /** Dirección de un proyecto publicado. */
  | (Base & Optional & { kind: "project" })
  | (Base & Optional & { kind: "photo" })
  | (Base & Optional & { kind: "clip" })
  | (Base & { kind: "texts"; item: string; max: number; minItems?: number; maxItems: number })
  | (Base & { kind: "list"; item: string; fields: Fields; minItems?: number; maxItems: number })
  /** Con `optional`, se deja todo vacío o se completa todo. */
  | (Base & Optional & { kind: "group"; fields: Fields });

export type Fields = { readonly [key: string]: Field };

export type PhotoRef = { assetId: string; alt: string };
export type ClipRef = { assetId: string };

type ValueOf<F, Photo, Clip> = F extends { kind: "text" | "markdown" | "date" | "project" }
  ? string
  : F extends { kind: "number" }
    ? number | null
    : F extends { kind: "flag" }
      ? boolean
      : F extends { kind: "choice"; options: infer O }
        ? Extract<keyof O, string> | ""
        : F extends { kind: "choices"; options: infer O }
          ? Extract<keyof O, string>[]
          : F extends { kind: "photo" }
            ? Photo | null
            : F extends { kind: "clip" }
              ? Clip | null
              : F extends { kind: "texts" }
                ? string[]
                : F extends { kind: "list"; fields: infer S }
                  ? Shape<S, Photo, Clip>[]
                  : F extends { kind: "group"; fields: infer S }
                    ? Shape<S, Photo, Clip>
                    : never;

type Shape<S, Photo, Clip> = { -readonly [K in keyof S]: ValueOf<S[K], Photo, Clip> };

/** Datos como se guardan: las fotos y los videos son referencias a la biblioteca. */
export type Values<S> = Shape<S, PhotoRef, ClipRef>;

export type ResolvedPhoto = { src: string; alt: string; width: number; height: number; blurDataURL: string };
export type ResolvedClip = {
  src1080: string;
  src720: string;
  poster: string;
  width: number;
  height: number;
  blurDataURL: string;
};

/** Datos como los usa el sitio, con las direcciones de las fotos y los videos. */
export type Resolved<S> = Shape<S, ResolvedPhoto, ResolvedClip>;

/** Datos sin tipo, para recorrerlos según sus campos. */
export type AnyValues = Record<string, unknown>;

export type Path = (string | number)[];
export type FieldIssue = { path: Path; message: string };

/* ---------- Borrador: estructura y límites ---------- */

const text = (max: number) => z.string().trim().max(max, `Use máximo ${max} caracteres.`);

function fieldSchema(field: Field): z.ZodType {
  switch (field.kind) {
    case "text":
    case "markdown":
      return text(field.max);
    case "project":
      return text(80);
    case "number": {
      const number = z.number().min(field.min, `${field.label}: mínimo ${field.min}.`).max(field.max, `${field.label}: máximo ${field.max}.`);
      return (field.integer ? number.int(`${field.label}: use un número entero.`) : number).nullable();
    }
    case "date":
      return z.union([z.literal(""), z.iso.date(`${field.label}: la fecha no es válida.`)]);
    case "flag":
      return z.boolean();
    case "choice":
      return z.enum(["", ...Object.keys(field.options)]);
    case "choices":
      return z.array(z.enum(Object.keys(field.options))).max(Object.keys(field.options).length);
    case "photo":
      return z.strictObject({ assetId: z.uuid(), alt: text(250) }).nullable();
    case "clip":
      return z.strictObject({ assetId: z.uuid() }).nullable();
    case "texts":
      return z.array(text(field.max)).max(field.maxItems);
    case "list":
      return z.array(shapeSchema(field.fields)).max(field.maxItems);
    case "group":
      return shapeSchema(field.fields);
  }
}

const shapeSchema = (fields: Fields) =>
  z.strictObject(Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, fieldSchema(field)])));

/** Un borrador puede estar incompleto, pero siempre tiene la misma estructura y límites. */
export function draftSchema<S extends Fields>(fields: S) {
  return shapeSchema(fields) as unknown as z.ZodType<Values<S>>;
}

/* ---------- Publicar: qué falta ---------- */

function isEmpty(field: Field, value: unknown): boolean {
  if (field.kind === "group") {
    return Object.entries(field.fields).every(([key, inner]) => isEmpty(inner, (value as AnyValues)[key]));
  }
  if (Array.isArray(value)) return value.length === 0;
  return value === "" || value === null || value === false;
}

const MISSING: Partial<Record<Field["kind"], string>> = {
  number: "escriba un número",
  date: "elija una fecha",
  choice: "elija una opción",
  project: "elija un proyecto",
  photo: "elija una foto",
  clip: "elija un video",
};

/** "Cargo: escriba el texto" → "Persona 2, Cargo: escriba el texto". */
const inside = (place: string, issues: FieldIssue[]) =>
  issues.map((issue) => ({ ...issue, message: `${place}, ${issue.message}` }));

function fieldIssues(field: Field, value: unknown, path: Path): FieldIssue[] {
  const required = !("optional" in field && field.optional);
  switch (field.kind) {
    case "flag":
      return [];
    case "markdown":
      if (value) return markdownIssues(value as string).map((message) => ({ path, message: `${field.label}: ${message}` }));
      break;
    case "choices":
      return new Set(value as string[]).size === (value as string[]).length
        ? []
        : [{ path, message: `${field.label}: hay opciones repetidas` }];
    case "texts":
    case "list": {
      const items = value as unknown[];
      const min = field.minItems ?? 0;
      const issues: FieldIssue[] =
        items.length < min
          ? [{ path, message: `${field.label}: agregue al menos ${min === 1 ? "un elemento" : `${min} elementos`}` }]
          : [];
      items.forEach((item, index) => {
        if (field.kind === "list") {
          const found = findIssues(field.fields, item as AnyValues, [...path, index]);
          issues.push(...inside(`${field.item} ${index + 1}`, found));
        }
        else if (!item) issues.push({ path: [...path, index], message: `${field.item} ${index + 1}: escriba el texto o quítelo` });
      });
      return issues;
    }
    case "group":
      return !required && isEmpty(field, value)
        ? []
        : inside(field.label, findIssues(field.fields, value as AnyValues, path));
    case "photo": {
      if (value && !(value as PhotoRef).alt) {
        return [{ path, message: `${field.label}: describa la foto para quienes usan lector de pantalla` }];
      }
    }
  }
  return required && isEmpty(field, value)
    ? [{ path, message: `${field.label}: ${MISSING[field.kind] ?? "escriba el texto"}` }]
    : [];
}

/** Lo que falta para publicar, según los campos. */
export function findIssues(fields: Fields, data: AnyValues, path: Path = []): FieldIssue[] {
  return Object.entries(fields).flatMap(([key, field]) => fieldIssues(field, data[key], [...path, key]));
}

/* ---------- Recorridos ---------- */

/** Copia los datos y cambia los valores que no son listas ni grupos. */
export function mapValues(
  fields: Fields,
  data: AnyValues,
  change: (field: Field, value: unknown, path: Path) => unknown,
  path: Path = [],
): AnyValues {
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => {
      const value = data[key];
      const here = [...path, key];
      if (field.kind === "group") return [key, mapValues(field.fields, value as AnyValues, change, here)];
      if (field.kind === "list") {
        return [key, (value as AnyValues[]).map((item, i) => mapValues(field.fields, item, change, [...here, i]))];
      }
      return [key, change(field, value, here)];
    }),
  );
}

/** Fotos y videos que usan los datos, sin repetir. */
export function assetRefs(fields: Fields, data: AnyValues) {
  const found = { imagen: new Set<string>(), video: new Set<string>() };
  mapValues(fields, data, (field, value) => {
    if (value && field.kind === "photo") found.imagen.add((value as PhotoRef).assetId);
    if (field.kind === "markdown") markdownPhotoIds(value as string).forEach((id) => found.imagen.add(id));
    if (value && field.kind === "clip") found.video.add((value as ClipRef).assetId);
    return value;
  });
  return { imagen: [...found.imagen], video: [...found.video] };
}

function emptyValue(field: Field): unknown {
  switch (field.kind) {
    case "number":
    case "photo":
    case "clip":
      return null;
    case "flag":
      return false;
    case "choices":
    case "texts":
    case "list":
      return [];
    case "group":
      return emptyValues(field.fields);
    default:
      return "";
  }
}

/** Datos vacíos para un contenido o un elemento nuevo. */
export function emptyValues<S extends Fields>(fields: S): Values<S> {
  return Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, emptyValue(field)])) as Values<S>;
}

/* ---------- Datos para el sitio ---------- */

export type AssetSource = {
  photo: (assetId: string) => Omit<ResolvedPhoto, "alt"> | undefined;
  clip: (assetId: string) => ResolvedClip | undefined;
};

function found<T>(asset: T | undefined, assetId: string): T {
  if (!asset) throw new Error(`Falta el archivo ${assetId}`);
  return asset;
}

function blankPrivate(fields: Fields, data: AnyValues): AnyValues {
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => {
      const value = data[key];
      if (field.private) return [key, emptyValue(field)];
      if (field.kind === "group") return [key, blankPrivate(field.fields, value as AnyValues)];
      if (field.kind === "list") return [key, (value as AnyValues[]).map((item) => blankPrivate(field.fields, item))];
      return [key, value];
    }),
  );
}

/**
 * Única salida de los datos hacia el sitio y la vista previa: vacía los datos
 * privados y cambia las referencias por las direcciones de los archivos.
 */
export function toPublic<S extends Fields>(fields: S, data: Values<S>, assets: AssetSource): Resolved<S> {
  return mapValues(fields, blankPrivate(fields, data as AnyValues), (field, value) => {
    if (field.kind === "markdown") return resolveMarkdown(value as string, (id) => assets.photo(id)?.src);
    if (field.kind === "photo" && value) {
      const { assetId, alt } = value as PhotoRef;
      const { src, width, height, blurDataURL } = found(assets.photo(assetId), assetId);
      return { src, alt, width, height, blurDataURL };
    }
    if (field.kind === "clip" && value) {
      const { assetId } = value as ClipRef;
      return found(assets.clip(assetId), assetId);
    }
    return value;
  }) as Resolved<S>;
}

/* ---------- Formulario: los números son texto mientras se escriben ---------- */

/** Como se escribe en Colombia: punto para los miles y coma para los decimales. */
const DECIMAL = /^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/;

/** `null` si está vacío y `undefined` si no se entiende. */
export function parseDecimal(value: string): number | null | undefined {
  const clean = value.trim();
  if (!clean) return null;
  if (!DECIMAL.test(clean)) return undefined;
  return Number(clean.replaceAll(".", "").replace(",", "."));
}

export const decimalText = (value: number | null) => (value === null ? "" : String(value).replace(".", ","));

export function toFormValues(fields: Fields, data: AnyValues): AnyValues {
  return mapValues(fields, data, (field, value) =>
    field.kind === "number" ? decimalText(value as number | null) : value,
  );
}

/** Convierte lo escrito en datos. Los números que no se entienden quedan en `issues`. */
export function fromFormValues(fields: Fields, form: AnyValues): { data: AnyValues; issues: FieldIssue[] } {
  const issues: FieldIssue[] = [];
  const data = mapValues(fields, form, (field, value, path) => {
    if (field.kind !== "number") return value;
    const number = parseDecimal(value as string);
    if (number !== undefined) return number;
    issues.push({ path, message: `${field.label}: use solo números, con coma para los decimales` });
    return null;
  });
  return { data, issues };
}
