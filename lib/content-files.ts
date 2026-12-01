import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { parse, YAMLParseError } from "yaml";
import { z } from "zod";
import { es } from "zod/locales";

// Lector de los archivos de texto (.md) de la Academia, el catálogo y los resultados:
// datos en YAML entre --- y, después, el contenido en Markdown.

/** Campos que tienen todos los archivos de contenido. */
export const baseFields = {
  publicado: z.boolean(),
  revisado: z.iso.date(),
};

export type ContentFile<T> = { file: string; number: number; slug: string; meta: T; body: string };

type ReadOptions<T extends { publicado: boolean }> = {
  /** Ruta absoluta de la carpeta. Debe armarse con textos fijos en quien llama. */
  dir: string;
  /** Carpeta como la ve quien edita, para los mensajes de error. */
  folder: string;
  schema: z.ZodType<T>;
};

const FILE_PATTERN = /^(\d+)-([a-z0-9-]+)\.md$/;
const spanish = es().localeError;

export function contentError(folder: string, file: string, message: string) {
  return new Error(`Revise el archivo ${folder}/${file}. ${message}`);
}

/** Separa los datos y el texto de un archivo, sin validar los datos. */
function splitFile(file: string, raw: string, folder: string) {
  const name = FILE_PATTERN.exec(file.replace(/^_/, ""));
  if (!name) {
    throw contentError(folder, file, 'El nombre debe ser como "04-nombre.md" (sin tildes, eñes ni espacios).');
  }

  const parts = /^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/.exec(raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"));
  if (!parts) throw contentError(folder, file, "Debe empezar con los datos entre dos líneas de ---.");

  let data: unknown;
  try {
    data = parse(parts[1]);
  } catch (error) {
    // +1 por la primera línea de ---.
    const line = error instanceof YAMLParseError ? error.linePos?.[0].line : undefined;
    const where = line ? `Hay un error cerca de la línea ${line + 1}.` : "Los datos entre --- están mal escritos.";
    throw contentError(folder, file, `${where} Revise las comillas y los espacios al inicio de las líneas.`);
  }

  return { file, number: Number(name[1]), slug: name[2], data, body: (parts[2] ?? "").trim() };
}

function validate<T extends { publicado: boolean }>(
  { data, ...rest }: ReturnType<typeof splitFile>,
  { folder, schema }: ReadOptions<T>,
): ContentFile<T> {
  const { file } = rest;
  const result = schema.safeParse(data, { error: spanish });
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      // Las listas se cuentan desde 1, como las cuenta quien edita.
      const where = issue.path.map((key) => (typeof key === "number" ? key + 1 : String(key))).join(".");
      return `${where || "datos"}: ${issue.message}`;
    });
    throw contentError(folder, file, `Datos incorrectos (${issues.join("; ")}).`);
  }

  return { ...rest, meta: result.data };
}

/** Un borrador puede estar incompleto: sus datos solo se validan al publicarlo. */
function isDraft(data: unknown) {
  return typeof data === "object" && data !== null && "publicado" in data && data.publicado === false;
}

/** Lee un solo archivo, aunque sea un borrador o empiece con "_". */
export function readContentFile<T extends { publicado: boolean }>(options: ReadOptions<T>, file: string) {
  return validate(splitFile(file, readFileSync(path.join(options.dir, file), "utf8"), options.folder), options);
}

/** Archivos publicados de una carpeta, en orden. Los que empiezan con "_" (guía y plantilla) no cuentan. */
export function readContentFolder<T extends { publicado: boolean }>(options: ReadOptions<T>) {
  const files = readdirSync(options.dir)
    .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
    .map((file) => splitFile(file, readFileSync(path.join(options.dir, file), "utf8"), options.folder))
    .filter((file) => !isDraft(file.data))
    .map((file) => validate(file, options))
    .sort((a, b) => a.number - b.number);

  for (const key of ["number", "slug"] as const) {
    if (new Set(files.map((file) => file[key])).size !== files.length) {
      throw new Error(
        `Hay dos archivos publicados con ${key === "number" ? "el mismo número" : "el mismo nombre"} en ${options.folder}.`,
      );
    }
  }
  return files;
}

/** Guarda el resultado en producción. En desarrollo relee los archivos para ver los cambios al recargar. */
export function cachedInProduction<T>(load: () => T): () => T {
  let cached: { value: T } | undefined;
  return () => {
    if (process.env.NODE_ENV !== "production") return load();
    cached ??= { value: load() };
    return cached.value;
  };
}

/**
 * Comprueba que exista un archivo de /public. Solo al compilar y en desarrollo:
 * en el servidor publicado, esa carpeta la entrega la CDN y no está en el disco.
 */
export function assertPublicFile(src: string) {
  const checking = process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;
  if (checking && !existsSync(path.join(/* turbopackIgnore: true */ process.cwd(), "public", src))) {
    throw new Error(`No existe el archivo "public${src}". Revise el nombre, incluidas las mayúsculas, o agregue el archivo.`);
  }
}

/** Convierte un subtítulo en ancla: "¿Qué es un excedente?" → "que-es-un-excedente". */
export function headingId(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" });

/** "2026-12-01" → "1 de diciembre de 2026". */
export function formatReviewed(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}
