import "server-only";

import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

import { BlobNotFoundError, del, get, head, put } from "@vercel/blob";

import { removeStaleFrom, takeFromQuarantine } from "./blob-quarantine";
import { ServiceError } from "./errors";

// Almacén de las fotos y videos públicos del sitio (la biblioteca del CMS).
// - Con PUBLIC_BLOB_READ_WRITE_TOKEN: un almacén público de Vercel Blob, en la
//   carpeta medios/. Nunca se usa BLOB_READ_WRITE_TOKEN, que podría ser la clave
//   del almacén privado.
// - Sin esa clave, solo en desarrollo: la carpeta .local/media.
// Los archivos privados de los clientes nunca van aquí (private-storage.ts).

export type MediaExtension = "webp" | "mp4";

const contentTypes: Record<MediaExtension, string> = { webp: "image/webp", mp4: "video/mp4" };

/** El nombre es la huella del contenido: no se puede adivinar ni salir de la carpeta. */
const FILE_PATTERN = /^([0-9a-f]{64})\.(webp|mp4)$/;

function localFolder() {
  // LOCAL_MEDIA_DIR: las pruebas usan una carpeta temporal.
  return (
    process.env.LOCAL_MEDIA_DIR ??
    path.join(/* turbopackIgnore: true */ process.cwd(), ".local", "media")
  );
}

const blobToken = () => process.env.PUBLIC_BLOB_READ_WRITE_TOKEN || undefined;

/** Un año: el nombre es la huella del contenido, así que un archivo nunca cambia. */
const IMMUTABLE_SECONDS = 365 * 24 * 60 * 60;

export function isLocalMediaEnabled() {
  return process.env.NODE_ENV !== "production";
}

/** Dónde se guardan los archivos nuevos, o `undefined` si no hay dónde. */
export function mediaStorageMode(): "local" | "blob" | undefined {
  if (blobToken()) return "blob";
  return isLocalMediaEnabled() ? "local" : undefined;
}

/**
 * Con Vercel Blob, el navegador sube los videos directo a la cuarentena del
 * almacén: así no los frena el límite de 4,5 MB de las funciones de Vercel.
 */
export const usesDirectMediaUpload = () => mediaStorageMode() === "blob";

/** Se llama antes de leer un archivo grande. */
export function requireMediaStorage() {
  if (!mediaStorageMode()) {
    throw new ServiceError("no_disponible", "La carga de archivos todavía no está disponible en internet.");
  }
}

/** Guarda el archivo y devuelve su dirección. Guardar dos veces el mismo contenido no lo cambia. */
export async function storeMedia(sha256: string, extension: MediaExtension, bytes: Uint8Array) {
  requireMediaStorage();
  const name = `${sha256}.${extension}`;
  if (!FILE_PATTERN.test(name)) throw new Error("Nombre de archivo no válido");

  const token = blobToken();
  if (token) {
    // Mismo nombre, mismo contenido: escribirlo otra vez no cambia nada.
    const stored = await put(`medios/${name}`, Buffer.from(bytes), {
      access: "public",
      token,
      contentType: contentTypes[extension],
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: IMMUTABLE_SECONDS,
    });
    return { storage: "blob" as const, url: stored.url };
  }

  const folder = localFolder();
  const target = path.join(/* turbopackIgnore: true */ folder, name);
  await mkdir(folder, { recursive: true });
  const exists = await stat(/* turbopackIgnore: true */ target).then(() => true, () => false);
  if (!exists) {
    // Primero con otro nombre: si algo falla, no queda un archivo incompleto con el nombre final.
    const temporary = path.join(/* turbopackIgnore: true */ folder, `${crypto.randomUUID()}.tmp`);
    try {
      const file = await open(temporary, "wx");
      try {
        await file.writeFile(bytes);
      } finally {
        await file.close();
      }
      await rename(temporary, target);
    } catch (error) {
      await rm(temporary, { force: true });
      throw error;
    }
  }
  return { storage: "local" as const, url: `/medios/${name}` };
}

/** Contenido de un archivo del almacén público, o `undefined` si no está. Lo usa la copia de los archivos. */
export async function readPublicMedia(name: string) {
  const token = blobToken();
  if (!token) throw new ServiceError("no_disponible", "Falta PUBLIC_BLOB_READ_WRITE_TOKEN.");
  if (!FILE_PATTERN.test(name)) throw new Error("Nombre de archivo no válido");
  const result = await get(`medios/${name}`, { access: "public", token, useCache: false });
  if (!result || result.statusCode !== 200) return undefined;
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}

/**
 * Si el archivo sigue en el almacén público. Pregunta al almacén y no a la red
 * de distribución, que puede seguir entregando por un rato un archivo borrado.
 */
export async function publicMediaExists(name: string) {
  const token = blobToken();
  if (!token) throw new ServiceError("no_disponible", "Falta PUBLIC_BLOB_READ_WRITE_TOKEN.");
  if (!FILE_PATTERN.test(name)) throw new Error("Nombre de archivo no válido");
  try {
    await head(`medios/${name}`, { token });
    return true;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return false;
    throw error;
  }
}

/**
 * Borra el archivo de una dirección de la biblioteca. Solo actúa sobre los que
 * guardó storeMedia (local o Blob); los del repositorio no se tocan.
 */
export async function removeStoredMedia(url: string) {
  const blob = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/medios\/([0-9a-f]{64}\.(?:webp|mp4))$/.exec(url);
  if (blob) {
    const token = blobToken();
    if (!token) throw new Error("Falta PUBLIC_BLOB_READ_WRITE_TOKEN");
    await del(`medios/${blob[1]}`, { token });
    return;
  }
  const local = /^\/medios\/([0-9a-f]{64}\.(?:webp|mp4))$/.exec(url);
  if (local) await rm(path.join(/* turbopackIgnore: true */ localFolder(), local[1]), { force: true });
}

/** Abre un archivo local para enviarlo, o `undefined` si no existe. */
export async function openLocalMedia(name: string) {
  const match = FILE_PATTERN.exec(name);
  if (!match || !isLocalMediaEnabled()) return undefined;
  try {
    const file = await open(path.join(/* turbopackIgnore: true */ localFolder(), name), "r");
    const { size } = await file.stat();
    return { file, size, contentType: contentTypes[match[2] as MediaExtension] };
  } catch {
    return undefined;
  }
}

/* ---------- Cuarentena de los videos ---------- */

export const MEDIA_QUARANTINE = "cuarentena/medios/";

/** Ruta que el navegador puede pedir: solo dentro de la cuarentena y sin subir de carpeta. */
export const isMediaQuarantinePath = (pathname: string) =>
  /^cuarentena\/medios\/[A-Za-z0-9-]+(\.[A-Za-z0-9]+)?$/.test(pathname);

/** Lee un video de la cuarentena y lo borra de allí, pase lo que pase. */
export async function takeQuarantinedMedia(pathname: string, maxBytes: number) {
  const token = blobToken();
  if (!token) throw new ServiceError("no_disponible", "La carga de archivos todavía no está disponible en internet.");
  if (!isMediaQuarantinePath(pathname)) throw new ServiceError("datos_invalidos", "No encontramos el archivo subido. Súbalo de nuevo.");
  return takeFromQuarantine(pathname, {
    token,
    access: "public",
    maxBytes,
    tooBig: "El video debe pesar máximo 30 MB. Si pesa más, súbalo a YouTube.",
  });
}

/** Videos que nunca se terminaron de subir. Devuelve cuántos borró. */
export const removeStaleMediaQuarantine = (olderThan: Date) => removeStaleFrom(blobToken(), MEDIA_QUARANTINE, olderThan);
