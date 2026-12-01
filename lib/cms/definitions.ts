import { z } from "zod";

import {
  articleFields,
  articleIssues,
  courseFields,
  courseIssues,
  isHttpsUrl,
  newsFields,
  newsIssues,
  productFields,
  resultFields,
  resultIssues,
  testimonialFields,
  videoFields,
  videoIssues,
} from "./collection-fields";
import { assetRefs, draftSchema, findIssues, type AnyValues, type FieldIssue, type Fields, type Values } from "./fields";
import {
  aboutFields,
  academyPageFields,
  calculatorFields,
  catalogPageFields,
  companyFields,
  contactFields,
  entitiesFields,
  homeFields,
  newsPageFields,
  projectsPageFields,
  resultsPageFields,
  solutionsFields,
} from "./page-fields";
import {
  isSlug,
  PROJECT_SCHEMA_VERSION,
  projectAssetIds,
  projectDraftSchema,
  projectPublishSchema,
  type ProjectData,
} from "./project-data";
import { isSingleType, type ContentType } from "./type-names";

export type { ContentType } from "./type-names";

/** Lo que el CMS necesita saber de cada tipo de contenido. */
export type ContentDefinition<T> = {
  schemaVersion: number;
  /** Nombre de uno solo y de la lista. En las secciones fijas son iguales. */
  name: string;
  plural: string;
  /** Estructura y límites: se revisa al guardar y al leer cada revisión. */
  draft: z.ZodType<T>;
  /** Reglas completas: se revisan al enviar a revisión y al publicar. */
  publish: z.ZodType<T>;
  /** Fotos y videos que usa, según el lugar donde se muestran. */
  assets: (data: T) => { imagen: string[]; video: string[] };
  title: (data: T) => string;
  /** Dirección pública. Los contenidos sin página propia usan su identificador. */
  slug: (data: T, entryId: string) => string;
};

/* ---------- Contenidos con campos declarados ---------- */

type FieldType<F extends Fields> = {
  name: string;
  plural: string;
  fields: F;
  issues?: (data: Values<F>) => FieldIssue[];
  title?: (data: Values<F>) => string;
  slug?: (data: Values<F>) => string;
};

/** Súbala cuando cambie la estructura y agregue la conversión en `readRevisionData`. */
const FIELD_SCHEMA_VERSION = 1;
const SINGLE_SLUG = "principal";

const fieldType = <F extends Fields>(type: FieldType<F>) => type;
const single = <F extends Fields>(name: string, fields: F, issues?: (data: Values<F>) => FieldIssue[]) =>
  fieldType({ name, plural: name, fields, issues });

const slugIssues = ({ slug }: { slug: string }): FieldIssue[] =>
  slug && !isSlug(slug)
    ? [{ path: ["slug"], message: "Dirección: use minúsculas, números y guiones, sin tildes, eñes ni espacios" }]
    : [];

function companyIssues({ telefono, correo, redes }: Values<typeof companyFields>): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (telefono && !/^\+57\d{10}$/.test(telefono)) {
    issues.push({ path: ["telefono"], message: "Teléfono: escriba +57 y los 10 números, sin espacios" });
  }
  if (correo && !z.email().safeParse(correo).success) issues.push({ path: ["correo"], message: "Correo: no es válido" });
  redes.forEach(({ enlace }, i) => {
    if (enlace && !isHttpsUrl(enlace)) {
      issues.push({ path: ["redes", i, "enlace"], message: `Red ${i + 1}: el enlace debe empezar con https://` });
    }
  });
  if (new Set(redes.map(({ red }) => red)).size !== redes.length) {
    issues.push({ path: ["redes"], message: "Redes sociales: hay una red repetida" });
  }
  return issues;
}

function solutionsIssues({ lineas, publicos }: Values<typeof solutionsFields>): FieldIssue[] {
  const issues: FieldIssue[] = lineas.flatMap(({ ancla }, i) =>
    ancla && !isSlug(ancla)
      ? [{ path: ["lineas", i, "ancla"], message: `Línea ${i + 1}: use minúsculas, números y guiones en la dirección` }]
      : [],
  );
  if (new Set(lineas.map(({ ancla }) => ancla)).size !== lineas.length) {
    issues.push({ path: ["lineas"], message: "Líneas de servicio: hay dos con la misma dirección" });
  }
  if (new Set(publicos.map(({ titulo }) => titulo)).size !== publicos.length) {
    issues.push({ path: ["publicos"], message: "Tipos de cliente: hay dos con el mismo nombre" });
  }
  return issues;
}

function calculatorIssues(data: Values<typeof calculatorFields>): FieldIssue[] {
  const { factura, factura_min: min, factura_max: max } = data;
  if (factura === null || min === null || max === null) return [];
  return min < max && factura >= min && factura <= max
    ? []
    : [{ path: ["factura"], message: "Factura inicial: debe estar entre la mínima y la máxima" }];
}

export const fieldTypes = {
  producto: fieldType({
    name: "Producto",
    plural: "Productos",
    fields: productFields,
    issues: slugIssues,
    title: (d) => d.nombre,
    slug: (d) => d.slug,
  }),
  articulo: fieldType({
    name: "Artículo",
    plural: "Artículos",
    fields: articleFields,
    issues: (d) => [...slugIssues(d), ...articleIssues(d)],
    title: (d) => d.titulo,
    slug: (d) => d.slug,
  }),
  video: fieldType({
    name: "Video educativo",
    plural: "Videos educativos",
    fields: videoFields,
    issues: videoIssues,
    title: (d) => d.titulo,
  }),
  curso: fieldType({
    name: "Curso",
    plural: "Cursos",
    fields: courseFields,
    issues: (d) => [...slugIssues(d), ...courseIssues(d)],
    title: (d) => d.nombre,
    slug: (d) => d.slug,
  }),
  resultado: fieldType({
    name: "Comparación de facturas",
    plural: "Comparaciones de facturas",
    fields: resultFields,
    issues: (d) => [...slugIssues(d), ...resultIssues(d)],
    title: (d) => d.titulo,
    slug: (d) => d.slug,
  }),
  noticia: fieldType({
    name: "Noticia",
    plural: "Noticias",
    fields: newsFields,
    issues: (d) => [...slugIssues(d), ...newsIssues(d)],
    title: (d) => d.titulo,
    slug: (d) => d.slug,
  }),
  testimonio: fieldType({
    name: "Testimonio",
    plural: "Testimonios",
    fields: testimonialFields,
    title: (d) => d.nombre,
  }),
  empresa: single("Datos de la empresa", companyFields, companyIssues),
  pagina_inicio: single("Inicio", homeFields),
  pagina_soluciones: single("Soluciones", solutionsFields, solutionsIssues),
  pagina_proyectos: single("Página de proyectos", projectsPageFields),
  pagina_nosotros: single("Nosotros y equipo", aboutFields),
  pagina_contacto: single("Contacto", contactFields),
  pagina_catalogo: single("Página del catálogo", catalogPageFields),
  pagina_academia: single("Páginas de la Academia", academyPageFields),
  pagina_resultados: single("Página de resultados", resultsPageFields),
  pagina_noticias: single("Página de noticias", newsPageFields),
  entidades: single("Entidades", entitiesFields),
  calculadora: single("Calculadora", calculatorFields, calculatorIssues),
};

/** Tipos con el editor general. Los proyectos tienen el suyo. */
export type FieldTypeName = keyof typeof fieldTypes;

type FieldData = { [K in FieldTypeName]: Values<(typeof fieldTypes)[K]["fields"]> };

/** Datos de cada tipo, como se guardan. */
export type ContentData = { proyecto: ProjectData } & FieldData;

export function isFieldType(type: ContentType): type is FieldTypeName {
  return Object.hasOwn(fieldTypes, type);
}

/** Lo que falta para publicar un contenido con campos declarados. */
export function typeIssues<K extends FieldTypeName>(type: K, data: ContentData[K]): FieldIssue[] {
  const { fields, issues } = fieldTypes[type] as unknown as FieldType<Fields>;
  return [...findIssues(fields, data as AnyValues), ...(issues?.(data as never) ?? [])];
}

function fromFields<K extends FieldTypeName>(type: K): ContentDefinition<ContentData[K]> {
  const definition = fieldTypes[type] as unknown as FieldType<Fields>;
  const draft = draftSchema(definition.fields) as unknown as z.ZodType<ContentData[K]>;
  return {
    schemaVersion: FIELD_SCHEMA_VERSION,
    name: definition.name,
    plural: definition.plural,
    draft,
    publish: draft.superRefine((data, ctx) => {
      for (const { path, message } of typeIssues(type, data)) ctx.addIssue({ code: "custom", path, message });
    }),
    assets: (data) => assetRefs(definition.fields, data as AnyValues),
    title: (data) => definition.title?.(data as never) || (isSingleType(type) ? definition.name : `${definition.name} sin nombre`),
    slug: (data, entryId) => (isSingleType(type) ? SINGLE_SLUG : (definition.slug?.(data as never) ?? entryId)),
  };
}

const fromFieldTypes = Object.fromEntries(
  (Object.keys(fieldTypes) as FieldTypeName[]).map((type) => [type, fromFields(type)]),
) as unknown as { [K in FieldTypeName]: ContentDefinition<ContentData[K]> };

/* ---------- Todos los tipos ---------- */

// Si falta un tipo de la lista, TypeScript muestra un error aquí.
export const contentDefinitions: { [K in ContentType]: ContentDefinition<ContentData[K]> } = {
  ...fromFieldTypes,
  proyecto: {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    name: "Proyecto",
    plural: "Proyectos",
    draft: projectDraftSchema,
    publish: projectPublishSchema,
    assets: (project) => {
      const video = project.video?.source === "archivo" ? [project.video.assetId] : [];
      return { imagen: projectAssetIds(project).filter((id) => !video.includes(id)), video };
    },
    title: (project) => project.name || "Proyecto sin nombre",
    slug: (project) => project.slug,
  },
};

/** Lee los datos guardados de una revisión. Falla si no tienen una estructura conocida. */
export function readRevisionData<K extends ContentType>(
  type: K,
  revision: { schemaVersion: number; data: unknown },
): ContentData[K] {
  const definition = contentDefinitions[type];
  // Aquí irán las conversiones cuando exista una versión 2.
  if (revision.schemaVersion !== definition.schemaVersion) {
    throw new Error(`Versión de datos desconocida en ${type}: ${revision.schemaVersion}`);
  }
  return definition.draft.parse(revision.data);
}
