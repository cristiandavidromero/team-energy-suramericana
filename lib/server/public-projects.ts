import "server-only";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { contentEntry, contentRedirect, contentRevision, mediaAsset } from "@/db/schema";
import { fileProjects, toProject } from "@/content/projects";
import { readRevisionData } from "@/lib/cms/definitions";
import { isSlug, projectAssetIds, type ProjectData } from "@/lib/cms/project-data";
import type { Project, ProjectClip } from "@/lib/projects";
import { youtubeId } from "@/lib/youtube";

import { getDb, type Executor } from "./db";

/** Se actualiza al publicar, ocultar o reordenar un proyecto. */
export const PROJECTS_TAG = "proyectos";

/**
 * Los proyectos tienen una sola fuente. Con CMS_PROJECTS=1 es la base: si
 * falla, hay un error y nunca se usan los archivos, que pueden estar viejos.
 */
export function usesProjectCms() {
  return process.env.CMS_PROJECTS === "1";
}

type Asset = typeof mediaAsset.$inferSelect;

/** Une los datos de un proyecto con sus fotos y su video. También la usa la vista previa. */
export function buildProject(data: ProjectData, assets: ReadonlyMap<string, Asset>): Project {
  const requireAsset = (id: string) => {
    const asset = assets.get(id);
    if (!asset) throw new Error(`Falta el archivo ${id}`);
    return asset;
  };

  let video: ProjectClip | null = null;
  if (data.video?.source === "youtube") {
    const { url, title, caption } = data.video;
    const id = youtubeId(url);
    // En un borrador, el enlace puede estar incompleto.
    if (id) video = { source: "youtube", youtubeId: id, title, caption };
  } else if (data.video) {
    const { assetId, title, caption } = data.video;
    const asset = requireAsset(assetId);
    video = {
      source: "archivo",
      title,
      caption,
      src1080: asset.url,
      src720: asset.smallUrl ?? asset.url,
      poster: asset.posterUrl ?? "",
      blurDataURL: asset.blurDataUrl,
    };
  }

  return {
    ...data,
    // Solo está vacía en un borrador: para publicar es obligatoria.
    power: data.power ?? 0,
    gallery: data.gallery.map(({ assetId, alt }) => {
      const { url, blurDataUrl } = requireAsset(assetId);
      return { src: url, alt, blurDataURL: blurDataUrl };
    }),
    video,
  };
}

/** Proyectos publicados y visibles, en el orden del CMS. */
export async function readPublishedProjects(executor: Executor): Promise<Project[]> {
  const rows = await executor
    .select({ slug: contentEntry.slug, schemaVersion: contentRevision.schemaVersion, data: contentRevision.data })
    .from(contentEntry)
    .innerJoin(contentRevision, eq(contentRevision.id, contentEntry.publishedRevisionId))
    .where(and(eq(contentEntry.type, "proyecto"), isNull(contentEntry.hiddenAt)))
    .orderBy(asc(contentEntry.position), asc(contentEntry.id));
  const projects = rows.map((row) => readRevisionData("proyecto", row));

  const ids = [...new Set(projects.flatMap(projectAssetIds))];
  const assets = ids.length > 0 ? await executor.select().from(mediaAsset).where(inArray(mediaAsset.id, ids)) : [];
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return projects.map((project) => buildProject(project, byId));
}

async function cachedProjects() {
  "use cache";
  cacheTag(PROJECTS_TAG);
  cacheLife("days");
  return readPublishedProjects(getDb());
}

const projectsFromFiles = fileProjects.map(toProject);

export async function getProjects(): Promise<Project[]> {
  return usesProjectCms() ? cachedProjects() : projectsFromFiles;
}

export async function getProject(slug: string) {
  return (await getProjects()).find((project) => project.slug === slug);
}

/** Dirección actual de un proyecto que cambió de dirección, si está visible. */
export async function findProjectRedirect(executor: Executor, slug: string) {
  const [row] = await executor
    .select({ slug: contentEntry.slug })
    .from(contentRedirect)
    .innerJoin(contentEntry, eq(contentEntry.id, contentRedirect.entryId))
    .where(
      and(
        eq(contentRedirect.type, "proyecto"),
        eq(contentRedirect.slug, slug),
        isNull(contentEntry.hiddenAt),
      ),
    );
  return row?.slug ?? undefined;
}

async function cachedRedirect(slug: string) {
  "use cache";
  cacheTag(PROJECTS_TAG);
  cacheLife("days");
  return (await findProjectRedirect(getDb(), slug)) ?? null;
}

export async function getProjectRedirect(slug: string) {
  // Una dirección imposible no llega a la base ni ocupa la caché.
  return usesProjectCms() && isSlug(slug) ? cachedRedirect(slug) : null;
}
