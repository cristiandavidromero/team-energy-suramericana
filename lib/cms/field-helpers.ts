import type { Field, Fields } from "./fields";

// Atajos para declarar campos. Conservan el tipo exacto de cada opción.

type Extra = { help?: string; optional?: boolean; private?: boolean };

/** Texto de una línea. */
export const line = (label: string, max = 160, extra: Extra = {}) => ({ kind: "text", label, max, ...extra }) as const;

/** Texto de varias líneas. */
export const paragraph = (label: string, max = 600, extra: Extra = {}) =>
  ({ kind: "text", multiline: true, label, max, ...extra }) as const;

export const markdown = (label: string, extra: Extra = {}) =>
  ({ kind: "markdown", label, max: 40_000, ...extra }) as const;

export const date = (label: string, extra: Extra = {}) => ({ kind: "date", label, ...extra }) as const;

export const flag = (label: string, help?: string) => ({ kind: "flag", label, help }) as const;

export const photo = (label: string, extra: Extra = {}) => ({ kind: "photo", label, ...extra }) as const;

export const clip = (label: string, extra: Extra = {}) => ({ kind: "clip", label, ...extra }) as const;

export const project = (label: string, extra: Extra = {}) => ({ kind: "project", label, ...extra }) as const;

export const number = (
  label: string,
  min: number,
  max: number,
  extra: Extra & { integer?: boolean; unit?: string } = {},
) => ({ kind: "number", label, min, max, ...extra }) as const;

export const choice = <const O extends Readonly<Record<string, string>>>(label: string, options: O, extra: Extra = {}) =>
  ({ kind: "choice", label, options, ...extra }) as const;

export const choices = <const O extends Readonly<Record<string, string>>>(label: string, options: O, help?: string) =>
  ({ kind: "choices", label, options, help }) as const;

type ListExtra = { help?: string; max?: number; minItems?: number; maxItems?: number };

/** Lista de textos cortos. `item` es el nombre de cada elemento. */
export const texts = (label: string, item: string, { max = 200, maxItems = 12, ...extra }: ListExtra = {}) =>
  ({ kind: "texts", label, item, max, maxItems, ...extra }) as const;

/** Lista de elementos con varios campos. */
export const list = <const F extends Fields>(
  label: string,
  item: string,
  fields: F,
  { maxItems = 12, help, minItems }: Omit<ListExtra, "max"> = {},
) => ({ kind: "list", label, item, fields, maxItems, help, minItems }) as const;

export const group = <const F extends Fields>(label: string, fields: F, extra: Extra = {}) =>
  ({ kind: "group", label, fields, ...extra }) as const;

/** Título y descripción para los buscadores. */
export const seo = group("Buscadores", {
  titulo: line("Título", 70, { help: "El nombre de la empresa se agrega solo." }),
  descripcion: paragraph("Descripción", 200, { help: "Resumen que puede aparecer en Google." }),
});

/** Comprueba que los campos cumplan el tipo, sin perder su forma exacta. */
export const defineFields = <const F extends Readonly<Record<string, Field>>>(fields: F) => fields;
