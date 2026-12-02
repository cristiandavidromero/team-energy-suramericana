import "server-only";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { contentEntry, contentRedirect, contentRevision, mediaAsset } from "@/db/schema";
import { logos } from "@/content/logos";
import { mediaImages, mediaVideos } from "@/content/media.generated";
import { fileSingles } from "@/content/site-data";
import {
  contentDefinitions,
  fieldTypes,
  readRevisionData,
  type ContentData,
  type ContentType,
  type FieldTypeName,
} from "@/lib/cms/definitions";
import { toPublic, type AssetSource, type Fields, type Resolved, type ResolvedClip, type ResolvedPhoto, type Values } from "@/lib/cms/fields";
import type { SingleType } from "@/lib/cms/type-names";
import { isSlug } from "@/lib/cms/project-data";

import { getDb, type Executor } from "./db";

// Contenido público. Tiene una sola fuente: con CMS_CONTENT=1 es la base. Si
// falla, hay un error y nunca se usan los archivos, que pueden estar viejos.

export function usesCms() {
  return process.env.CMS_CONTENT === "1";
}

/** Etiqueta de la caché de un tipo. Se actualiza al publicar, ocultar u ordenar. */
export const contentTag = (type: ContentType) => `cms-${type}`;

/** Datos de cada tipo para el sitio: sin datos privados y con las direcciones de sus archivos. */
export type PublicData = { [K in FieldTypeName]: Resolved<(typeof fieldTypes)[K]["fields"]> };
export type PublicEntry<K extends FieldTypeName> = { slug: string; data: PublicData[K] };

/* ---------- Archivos ---------- */

type Asset = typeof mediaAsset.$inferSelect;

/** Fotos y videos de la biblioteca. */
export function librarySource(assets: readonly Asset[]): AssetSource {
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return {
    photo: (id) => {
      const asset = byId.get(id);
      if (asset?.kind !== "imagen") return undefined;
      return { src: asset.url, width: asset.width, height: asset.height, blurDataURL: asset.blurDataUrl };
    },
    clip: (id) => {
      const asset = byId.get(id);
      if (asset?.kind !== "video") return undefined;
      return {
        src1080: asset.url,
        src720: asset.smallUrl ?? asset.url,
        poster: asset.posterUrl ?? "",
        width: asset.width,
        height: asset.height,
        blurDataURL: asset.blurDataUrl,
      };
    },
  };
}

const filePhotos = new Map<string, Omit<ResolvedPhoto, "alt">>([
  ...Object.values(mediaImages).map(
    ({ src, width, height, blurDataURL }) => [src, { src, width, height, blurDataURL }] as const,
  ),
  ...Object.values(logos).map((logo) => [logo.src, { ...logo, blurDataURL: "" }] as const),
]);
const fileClips = new Map<string, ResolvedClip>(
  Object.values(mediaVideos).map(({ src1080, src720, poster, width, height, blurDataURL }) => [
    src1080,
    { src1080, src720, poster, width, height, blurDataURL },
  ]),
);

/** Fotos y videos del repositorio: su identificador es su dirección. */
export const fileSource: AssetSource = {
  photo: (src) => filePhotos.get(src),
  clip: (src) => fileClips.get(src),
};

/** Datos de un contenido para el sitio o la vista previa. */
export function toPublicData<K extends FieldTypeName>(type: K, data: ContentData[K], assets: AssetSource): PublicData[K] {
  return toPublic(fieldTypes[type].fields as Fields, data as Values<Fields>, assets) as PublicData[K];
}

/* ---------- Lectura ---------- */

/** Contenidos publicados y visibles de un tipo, en el orden del CMS. */
export async function readPublishedEntries<K extends FieldTypeName>(
  executor: Executor,
  type: K,
): Promise<PublicEntry<K>[]> {
  const rows = await executor
    .select({ slug: contentEntry.slug, schemaVersion: contentRevision.schemaVersion, data: contentRevision.data })
    .from(contentEntry)
    .innerJoin(contentRevision, eq(contentRevision.id, contentEntry.publishedRevisionId))
    .where(and(eq(contentEntry.type, type), isNull(contentEntry.hiddenAt)))
    .orderBy(asc(contentEntry.position), asc(contentEntry.id));
  const entries = rows.map((row) => ({ slug: row.slug ?? "", data: readRevisionData(type, row) }));

  const ids = [
    ...new Set(
      entries.flatMap(({ data }) => {
        const { imagen, video } = contentDefinitions[type].assets(data);
        return [...imagen, ...video];
      }),
    ),
  ];
  const assets = ids.length > 0 ? await executor.select().from(mediaAsset).where(inArray(mediaAsset.id, ids)) : [];
  const source = librarySource(assets);
  return entries.map(({ slug, data }) => ({ slug, data: toPublicData(type, data, source) }));
}

async function cachedEntries(type: FieldTypeName) {
  "use cache";
  cacheTag(contentTag(type));
  cacheLife("days");
  return readPublishedEntries(getDb(), type);
}

/** Contenidos publicados del CMS. Llámela solo si `usesCms()`. */
export async function getCmsEntries<K extends FieldTypeName>(type: K) {
  return (await cachedEntries(type)) as PublicEntry<K>[];
}

/** Una sección fija. Debe existir: se crea al importar el contenido. */
export async function getSection<K extends SingleType>(type: K): Promise<PublicData[K]> {
  if (!usesCms()) return toPublicData(type, fileSingles[type] as ContentData[K], fileSource);
  const [entry] = await getCmsEntries(type);
  if (!entry) throw new Error(`Falta importar la sección "${type}". Ejecute: npm run cms:importar`);
  return entry.data;
}

/* ---------- Direcciones anteriores ---------- */

/** Dirección actual de un contenido que cambió de dirección, si está visible. */
export async function findRedirect(executor: Executor, type: ContentType, slug: string) {
  const [row] = await executor
    .select({ slug: contentEntry.slug })
    .from(contentRedirect)
    .innerJoin(contentEntry, eq(contentEntry.id, contentRedirect.entryId))
    .where(and(eq(contentRedirect.type, type), eq(contentRedirect.slug, slug), isNull(contentEntry.hiddenAt)));
  return row?.slug ?? undefined;
}

async function cachedRedirect(type: ContentType, slug: string) {
  "use cache";
  cacheTag(contentTag(type));
  cacheLife("days");
  return (await findRedirect(getDb(), type, slug)) ?? null;
}

export async function getRedirect(type: ContentType, slug: string) {
  // Una dirección imposible no llega a la base ni ocupa la caché.
  return usesCms() && isSlug(slug) ? cachedRedirect(type, slug) : null;
}
