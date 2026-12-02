import "server-only";

import { createHash } from "node:crypto";

import { and, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";

import { contentEntry, contentRevision, contentRevisionMedia, mediaAsset } from "@/db/schema";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "@/lib/cms/media-limits";
import { checkMp4 } from "@/lib/cms/mp4";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb } from "./db";
import { ServiceError } from "./errors";
import {
  isMediaQuarantinePath,
  removeStoredMedia,
  requireMediaStorage,
  storeMedia,
  takeQuarantinedMedia,
  usesDirectMediaUpload,
} from "./media-storage";

export type MediaAsset = typeof mediaAsset.$inferSelect;

const MAX_SIDE = 2400;
/** Evita que una imagen pequeña pero con millones de píxeles agote la memoria. */
const MAX_PIXELS = 50_000_000;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

const invalid = (message: string) => new ServiceError("datos_invalidos", message);

const detailsSchema = z.strictObject({
  name: z.string().trim().min(1, "Escriba un nombre para encontrarlo.").max(120, "Use máximo 120 caracteres."),
  defaultAlt: z.string().trim().max(250, "Use máximo 250 caracteres."),
});

export type MediaDetails = z.input<typeof detailsSchema>;

const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/**
 * Crea la foto de nuevo en WebP. El resultado solo tiene la imagen: no conserva
 * la ubicación, otros datos ocultos ni contenido agregado al archivo.
 */
async function processImage(input: Uint8Array) {
  if (input.length === 0 || input.length > MAX_IMAGE_BYTES) throw invalid("La foto debe pesar máximo 4 MB.");
  try {
    const source = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" });
    const { format } = await source.metadata();
    if (!format || !ALLOWED_FORMATS.has(format)) throw invalid("Use una foto JPG, PNG o WebP.");

    const { data, info } = await source
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 5 })
      .toBuffer({ resolveWithObject: true });
    const blur = await sharp(data).resize(16).webp({ quality: 40 }).toBuffer();
    return {
      bytes: data,
      width: info.width,
      height: info.height,
      blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
    };
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw invalid("No pudimos abrir la foto. Use otra en JPG, PNG o WebP.");
  }
}

type NewAsset = Omit<typeof mediaAsset.$inferInsert, "uploadedBy">;

/** Registra el archivo. Si ya estaba en la biblioteca, devuelve el existente. */
async function registerAsset(actor: Actor, values: NewAsset) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "archivos.gestionar");
    const [created] = await tx
      .insert(mediaAsset)
      .values({ ...values, uploadedBy: actor.userId })
      .onConflictDoNothing({ target: mediaAsset.sha256 })
      .returning();
    if (created) {
      await recordAudit(tx, {
        actorId: actor.userId,
        action: "archivo.subido",
        entityType: "archivo",
        entityId: created.id,
        details: { nombre: created.name, tipo: created.kind, bytes: created.bytes },
      });
      return { asset: created, duplicate: false };
    }
    const [existing] = await tx.select().from(mediaAsset).where(eq(mediaAsset.sha256, values.sha256));
    if (existing.archivedAt) {
      throw new ServiceError("conflicto", `Este archivo ya está en la biblioteca, archivado como "${existing.name}". Reactívelo.`);
    }
    return { asset: existing, duplicate: true };
  });
}

/** Comprueba el permiso antes de recibir un archivo grande. */
export async function authorizeUpload(actor: Actor) {
  await authorize(getDb(), actor, "archivos.gestionar");
  requireMediaStorage();
}

export async function uploadImage(actor: Actor, input: Uint8Array, details: MediaDetails) {
  await authorizeUpload(actor);
  const data = detailsSchema.parse(details);
  const image = await processImage(input);
  const sha256 = hash(image.bytes);
  const stored = await storeMedia(sha256, "webp", image.bytes);
  return registerAsset(actor, {
    ...data,
    ...stored,
    kind: "imagen",
    sha256,
    bytes: image.bytes.length,
    width: image.width,
    height: image.height,
    blurDataUrl: image.blurDataUrl,
  });
}

/** El MP4 no se convierte. La portada la crea el navegador y aquí se procesa como una foto. */
export async function uploadVideo(
  actor: Actor,
  video: Uint8Array,
  posterInput: Uint8Array,
  details: MediaDetails,
) {
  await authorizeUpload(actor);
  const data = detailsSchema.parse(details);
  if (video.length === 0 || video.length > MAX_VIDEO_BYTES) {
    throw invalid("El video debe pesar máximo 30 MB. Si pesa más, súbalo a YouTube.");
  }
  const problem = checkMp4(video);
  if (problem) throw invalid(problem);

  const poster = await processImage(posterInput);
  const sha256 = hash(video);
  const storedPoster = await storeMedia(hash(poster.bytes), "webp", poster.bytes);
  const stored = await storeMedia(sha256, "mp4", video);
  const result = await registerAsset(actor, {
    ...data,
    ...stored,
    kind: "video",
    posterUrl: storedPoster.url,
    sha256,
    bytes: video.length,
    width: poster.width,
    height: poster.height,
    blurDataUrl: poster.blurDataUrl,
  });
  // El video ya estaba: conserva su portada, y la nueva no la usa nadie.
  if (result.duplicate && result.asset.posterUrl !== storedPoster.url && !(await isReferenced(storedPoster.url))) {
    await removeStoredMedia(storedPoster.url).catch(() => {});
  }
  return result;
}

/** Si algún archivo de la biblioteca usa esta dirección (como foto, portada o versión pequeña). */
async function isReferenced(url: string) {
  const [row] = await getDb()
    .select({ id: mediaAsset.id })
    .from(mediaAsset)
    .where(or(eq(mediaAsset.url, url), eq(mediaAsset.posterUrl, url), eq(mediaAsset.smallUrl, url)))
    .limit(1);
  return Boolean(row);
}

/** Si el navegador debe subir los videos directo al almacén. */
export async function mediaUploadMode(actor: Actor) {
  await authorizeUpload(actor);
  return { direct: usesDirectMediaUpload() };
}

/**
 * Permiso para que el navegador suba un video a la cuarentena del almacén
 * público. Devuelve los tipos permitidos.
 */
export async function authorizeDirectMediaUpload(actor: Actor, pathname: string) {
  await authorizeUpload(actor);
  if (!usesDirectMediaUpload()) throw new ServiceError("no_disponible", "La subida directa no está disponible.");
  if (!isMediaQuarantinePath(pathname)) throw invalid("Ruta de subida no válida.");
  return ["video/mp4"];
}

/** Termina la subida directa de un video: lo saca de la cuarentena y lo revisa como cualquier otro. */
export async function uploadVideoFromQuarantine(
  actor: Actor,
  pathname: string,
  posterInput: Uint8Array,
  details: MediaDetails,
) {
  // El permiso y los datos se revisan antes de tocar la cuarentena.
  await authorizeUpload(actor);
  detailsSchema.parse(details);
  if (!usesDirectMediaUpload()) throw new ServiceError("no_disponible", "La subida directa no está disponible.");
  const video = await takeQuarantinedMedia(pathname, MAX_VIDEO_BYTES);
  return uploadVideo(actor, video, posterInput, details);
}

/** Biblioteca completa, con los contenidos que usan cada archivo en alguna revisión. */
export async function listMedia(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    const uses = tx
      .select({
        assetId: contentRevisionMedia.assetId,
        total: sql<number>`count(distinct ${contentEntry.id})::int`.as("total"),
      })
      .from(contentRevisionMedia)
      .innerJoin(contentRevision, eq(contentRevision.id, contentRevisionMedia.revisionId))
      .innerJoin(contentEntry, eq(contentEntry.id, contentRevision.entryId))
      .groupBy(contentRevisionMedia.assetId)
      .as("uses");
    const rows = await tx
      .select({ asset: mediaAsset, uses: uses.total })
      .from(mediaAsset)
      .leftJoin(uses, eq(uses.assetId, mediaAsset.id))
      .orderBy(desc(mediaAsset.createdAt), desc(mediaAsset.id));
    return rows.map((row) => ({ ...row.asset, uses: row.uses ?? 0 }));
  });
}

/**
 * Elimina para siempre un archivo subido al panel, también de su almacén. Solo
 * si ningún contenido lo usa en ninguna versión: así el historial nunca queda
 * con fotos que faltan. Los archivos del repositorio no se borran desde aquí.
 */
export async function deleteMedia(actor: Actor, assetId: string) {
  const id = z.uuid().safeParse(assetId);
  if (!id.success) throw new ServiceError("no_encontrado", "El archivo no existe.");
  const removed = await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "archivos.gestionar");
    const [asset] = await tx.select().from(mediaAsset).where(eq(mediaAsset.id, id.data)).for("update");
    if (!asset) throw new ServiceError("no_encontrado", "El archivo no existe.");
    if (asset.storage === "repositorio") {
      throw new ServiceError("conflicto", "Este archivo es parte del sitio y no se puede eliminar desde el panel. Archívelo.");
    }
    const [use] = await tx
      .select({ total: sql<number>`count(distinct ${contentRevision.entryId})::int` })
      .from(contentRevisionMedia)
      .innerJoin(contentRevision, eq(contentRevision.id, contentRevisionMedia.revisionId))
      .where(eq(contentRevisionMedia.assetId, asset.id));
    if (use.total > 0) {
      throw new ServiceError(
        "conflicto",
        use.total === 1
          ? "No se puede eliminar: un contenido lo usa en alguna de sus versiones. Archívelo."
          : `No se puede eliminar: ${use.total} contenidos lo usan en alguna de sus versiones. Archívelo.`,
      );
    }
    await tx.delete(mediaAsset).where(eq(mediaAsset.id, asset.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "archivo.eliminado",
      entityType: "archivo",
      entityId: asset.id,
      details: { nombre: asset.name, tipo: asset.kind, bytes: asset.bytes },
    });
    // Un mismo archivo puede servir a otro registro (por ejemplo, una portada igual a una foto).
    const urls = [asset.url, asset.posterUrl, asset.smallUrl].filter((url): url is string => Boolean(url));
    const shared = await tx
      .select({ url: mediaAsset.url, posterUrl: mediaAsset.posterUrl, smallUrl: mediaAsset.smallUrl })
      .from(mediaAsset)
      .where(and(ne(mediaAsset.id, asset.id), or(inArray(mediaAsset.url, urls), inArray(mediaAsset.posterUrl, urls), inArray(mediaAsset.smallUrl, urls))));
    const inUse = new Set(shared.flatMap((row) => [row.url, row.posterUrl, row.smallUrl]));
    return { name: asset.name, files: urls.filter((url) => !inUse.has(url)) };
  });

  // Después de confirmar el cambio en la base. Si el almacén falla, queda un
  // archivo sin registro que no se muestra en ningún lado; se avisa en los registros.
  for (const url of removed.files) {
    await removeStoredMedia(url).catch((error: unknown) => {
      console.error("[biblioteca] No se pudo borrar un archivo del almacén:", error instanceof Error ? error.message : "error");
    });
  }
  return { name: removed.name };
}

/** Archivos indicados, para mostrar una vista previa. */
export async function getMedia(actor: Actor, ids: string[]) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    return ids.length > 0 ? tx.select().from(mediaAsset).where(inArray(mediaAsset.id, ids)) : [];
  });
}

async function changeAsset(
  actor: Actor,
  assetId: string,
  action: string,
  values: Partial<Pick<typeof mediaAsset.$inferInsert, "name" | "defaultAlt">> | { archived: boolean },
) {
  const id = z.uuid().safeParse(assetId);
  if (!id.success) throw new ServiceError("no_encontrado", "El archivo no existe.");
  await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "archivos.gestionar");
    const set =
      "archived" in values ? { archivedAt: values.archived ? sql`now()` : null } : values;
    const [updated] = await tx
      .update(mediaAsset)
      .set(set)
      .where(eq(mediaAsset.id, id.data))
      .returning({ id: mediaAsset.id, name: mediaAsset.name });
    if (!updated) throw new ServiceError("no_encontrado", "El archivo no existe.");
    await recordAudit(tx, {
      actorId: actor.userId,
      action,
      entityType: "archivo",
      entityId: updated.id,
      details: { nombre: updated.name },
    });
  });
}

/** La descripción es la sugerida: cambiarla no modifica los proyectos que ya usan la foto. */
export async function updateMedia(actor: Actor, assetId: string, details: MediaDetails) {
  await changeAsset(actor, assetId, "archivo.editado", detailsSchema.parse(details));
}

/** Archivar lo quita de las opciones, pero no del sitio ni del historial. */
export async function setMediaArchived(actor: Actor, assetId: string, archived: boolean) {
  await changeAsset(actor, assetId, archived ? "archivo.archivado" : "archivo.reactivado", { archived });
}
