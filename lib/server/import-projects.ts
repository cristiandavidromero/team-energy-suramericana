import "server-only";

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { eq, inArray, max, or, sql } from "drizzle-orm";

import { contentEntry, contentRedirect, mediaAsset } from "@/db/schema";
import { mediaImages, mediaVideos } from "@/content/media.generated";
import { fileProjects, toProject, type FileProject } from "@/content/projects";
import { projectPublishSchema, projectAssetIds, type ProjectData } from "@/lib/cms/project-data";

import { recordAudit } from "./audit";
import { CONTENT_LOCK, insertRevision } from "./content";
import { getDb, type Executor } from "./db";
import { readPublishedProjects } from "./public-projects";

type MediaFile = Omit<typeof mediaAsset.$inferInsert, "id">;

const readableName = (id: string) => id.replaceAll("-", " ").replace(/^./, (letter) => letter.toUpperCase());

/** Datos de una foto o un video de public/media, con la huella de su contenido. */
async function describe(url: string, rest: Omit<MediaFile, "url" | "sha256" | "bytes" | "storage">) {
  const bytes = await readFile(path.join(process.cwd(), "public", url));
  return {
    ...rest,
    url,
    storage: "repositorio" as const,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    bytes: bytes.length,
  };
}

/** Agrega a la biblioteca las fotos y los videos del sitio que falten. */
async function importMedia(tx: Executor) {
  const files = await Promise.all([
    ...Object.entries(mediaImages).map(([id, image]) =>
      describe(image.src, {
        kind: "imagen",
        name: readableName(id),
        width: image.width,
        height: image.height,
        blurDataUrl: image.blurDataURL,
        defaultAlt: image.alt,
      }),
    ),
    ...Object.entries(mediaVideos).map(([id, video]) =>
      describe(video.src1080, {
        kind: "video",
        name: readableName(id),
        smallUrl: video.src720,
        posterUrl: video.poster,
        width: video.width,
        height: video.height,
        blurDataUrl: video.blurDataURL,
      }),
    ),
  ]);

  const created = await tx.insert(mediaAsset).values(files).onConflictDoNothing().returning({ id: mediaAsset.id });
  const rows = await tx
    .select({ id: mediaAsset.id, url: mediaAsset.url })
    .from(mediaAsset)
    .where(inArray(mediaAsset.url, files.map((file) => file.url)));
  return { created: created.length, idByUrl: new Map(rows.map((row) => [row.url, row.id])) };
}

function toProjectData(project: FileProject, idByUrl: ReadonlyMap<string, string>): ProjectData {
  const assetId = (url: string) => {
    const id = idByUrl.get(url);
    if (!id) throw new Error(`No está en la biblioteca: ${url}`);
    return id;
  };
  const { gallery, video, ...data } = toProject(project);
  return projectPublishSchema.parse({
    ...data,
    gallery: gallery.map(({ src, alt }) => ({ assetId: assetId(src), alt })),
    video:
      video?.source === "archivo"
        ? { source: "archivo", assetId: assetId(video.src1080), title: video.title, caption: video.caption }
        : null,
  });
}

/**
 * Pasa los proyectos de content/projects.ts al CMS, ya publicados. Se hace todo
 * o nada: si un proyecto importado no queda igual al del sitio, no se guarda
 * ningún cambio. Los que ya existen no se tocan, aunque se hayan editado u ocultado.
 */
export async function importProjects() {
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${CONTENT_LOCK})`);
    const media = await importMedia(tx);
    const imported: FileProject[] = [];
    const skipped: string[] = [];

    for (const project of fileProjects) {
      // También cuenta si el proyecto cambió de dirección en el CMS.
      const [existing] = await tx
        .select({ id: contentEntry.id })
        .from(contentEntry)
        .leftJoin(contentRedirect, eq(contentRedirect.entryId, contentEntry.id))
        .where(or(eq(contentEntry.slug, project.slug), eq(contentRedirect.slug, project.slug)));
      if (existing) {
        skipped.push(project.slug);
        continue;
      }

      const data = toProjectData(project, media.idByUrl);
      const [last] = await tx
        .select({ position: max(contentEntry.position) })
        .from(contentEntry)
        .where(eq(contentEntry.type, "proyecto"));
      const [entry] = await tx
        .insert(contentEntry)
        .values({ type: "proyecto", position: (last.position ?? 0) + 1 })
        .returning({ id: contentEntry.id });
      const revision = await insertRevision(tx, {
        type: "proyecto",
        entryId: entry.id,
        data,
        authorId: null,
        assetIds: projectAssetIds(data),
      });
      await tx
        .update(contentEntry)
        .set({
          slug: data.slug,
          draftRevisionId: revision.id,
          publishedRevisionId: revision.id,
          publishedAt: sql`now()`,
        })
        .where(eq(contentEntry.id, entry.id));
      await recordAudit(tx, {
        actorId: null,
        action: "contenido.importado",
        entityType: "proyecto",
        entityId: entry.id,
        details: { titulo: data.name },
      });
      imported.push(project);
    }

    const published = await readPublishedProjects(tx);
    for (const project of imported) {
      const expected = toProject(project);
      const actual = published.find((item) => item.slug === project.slug);
      if (!isDeepStrictEqual(actual, expected)) {
        throw new Error(`${project.name} no quedó igual al del sitio. No se guardó ningún cambio.`);
      }
    }
    // Si todos son nuevos, también deben conservar el orden.
    if (skipped.length === 0 && published.length === fileProjects.length) {
      const sameOrder = published.every((project, i) => project.slug === fileProjects[i].slug);
      if (!sameOrder) throw new Error("Los proyectos no quedaron en el mismo orden. No se guardó ningún cambio.");
    }

    return { media: media.created, imported: imported.map((project) => project.slug), skipped };
  });
}
