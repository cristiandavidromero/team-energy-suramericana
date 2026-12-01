import type { z } from "zod";

import {
  PROJECT_SCHEMA_VERSION,
  projectAssetIds,
  projectDraftSchema,
  projectPublishSchema,
  type ProjectData,
} from "./project-data";

/** Lo que el CMS necesita saber de cada tipo de contenido. */
type ContentDefinition<T> = {
  schemaVersion: number;
  /** Estructura y límites: se revisa al guardar y al leer cada revisión. */
  draft: z.ZodType<T>;
  /** Reglas completas: se revisan al enviar a revisión y al publicar. */
  publish: z.ZodType<T>;
  /** Fotos y videos que usa, según el lugar donde se muestran. */
  assets: (data: T) => { imagen: string[]; video: string[] };
  title: (data: T) => string;
  slug: (data: T) => string;
};

/** Datos de cada tipo. Cada fase agrega los suyos. */
export type ContentData = { proyecto: ProjectData };
export type ContentType = keyof ContentData;

export const contentDefinitions: { [K in ContentType]: ContentDefinition<ContentData[K]> } = {
  proyecto: {
    schemaVersion: PROJECT_SCHEMA_VERSION,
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
