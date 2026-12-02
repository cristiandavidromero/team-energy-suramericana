import "server-only";

import { mkdir, open, rm } from "node:fs/promises";
import path from "node:path";

import { del, get, list, put } from "@vercel/blob";

import { ServiceError } from "./errors";
import { streamFile } from "./file-stream";

// Almacén de los archivos privados de los clientes, separado del público.
// - Con PRIVATE_BLOB_READ_WRITE_TOKEN: un almacén privado de Vercel Blob. Nada
//   se puede abrir sin pasar por openProjectFile, que comprueba el acceso.
// - Sin esa clave, solo en desarrollo: la carpeta .local/privado.
// En producción sin la clave, los archivos privados no están disponibles.

export type StorageKind = "local" | "blob";

const UUID = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const LOCAL_KEY = new RegExp(`^${UUID}$`);
const BLOB_KEY = new RegExp(`^privado/${UUID}$`);

const unavailable = () =>
  new ServiceError("no_disponible", "Los archivos privados todavía no están disponibles en internet.");

const blobToken = () => process.env.PRIVATE_BLOB_READ_WRITE_TOKEN || undefined;

function localFolder() {
  // LOCAL_PRIVATE_DIR: las pruebas usan una carpeta temporal.
  return process.env.LOCAL_PRIVATE_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".local", "privado");
}

function localPath(key: string) {
  if (!LOCAL_KEY.test(key)) throw new Error("Identificador de archivo no válido");
  return path.join(/* turbopackIgnore: true */ localFolder(), key);
}

/** Dónde se guardan los archivos nuevos, o `undefined` si no hay dónde. */
export function privateStorageMode(): StorageKind | undefined {
  if (blobToken()) return "blob";
  return process.env.NODE_ENV !== "production" ? "local" : undefined;
}

/** Se llama antes de leer un archivo grande. */
export function requirePrivateStorage() {
  if (!privateStorageMode()) throw unavailable();
}

/**
 * Con Vercel Blob, el navegador sube el archivo directo a la cuarentena del
 * almacén: así no lo frena el límite de 4,5 MB de las funciones de Vercel.
 */
export const usesDirectUpload = () => privateStorageMode() === "blob";

/** Guarda el contenido con un nombre al azar, que no depende de los datos. */
export async function storePrivateFile(bytes: Uint8Array, contentType: string): Promise<{ storage: StorageKind; key: string }> {
  const mode = privateStorageMode();
  if (!mode) throw unavailable();
  const id = crypto.randomUUID();

  if (mode === "blob") {
    const key = `privado/${id}`;
    await put(key, Buffer.from(bytes), {
      access: "private",
      token: blobToken(),
      contentType,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return { storage: "blob", key };
  }

  await mkdir(/* turbopackIgnore: true */ localFolder(), { recursive: true });
  const file = await open(/* turbopackIgnore: true */ localPath(id), "wx");
  try {
    await file.writeFile(bytes);
  } finally {
    await file.close();
  }
  return { storage: "local", key: id };
}

/** Solo para archivos rechazados o que no alcanzaron a registrarse. */
export async function removePrivateFile(storage: StorageKind, key: string) {
  if (storage === "blob") {
    if (!BLOB_KEY.test(key)) throw new Error("Identificador de archivo no válido");
    const token = blobToken();
    if (token) await del(key, { token });
    return;
  }
  await rm(/* turbopackIgnore: true */ localPath(key), { force: true });
}

/** Contenido del archivo, por partes. Quien lo pide debe leerlo o cancelarlo. */
export async function openPrivateStream(storage: StorageKind, key: string): Promise<ReadableStream<Uint8Array>> {
  if (storage === "blob") {
    const token = blobToken();
    if (!token) throw unavailable();
    if (!BLOB_KEY.test(key)) throw new Error("Identificador de archivo no válido");
    const result = await get(key, { access: "private", token, useCache: false });
    if (!result || result.statusCode !== 200) throw new Error("El archivo no está en el almacén privado");
    return result.stream;
  }
  // Los archivos locales solo existen en este computador.
  if (process.env.NODE_ENV === "production") throw unavailable();
  return streamFile(await open(/* turbopackIgnore: true */ localPath(key), "r"));
}

/* ---------- Cuarentena de las subidas directas ---------- */

/** Carpeta donde el navegador puede subir un archivo para un registro. */
export const quarantinePrefix = (projectId: string, recordId: string) => `cuarentena/${projectId}/${recordId}/`;

/**
 * Lee un archivo de la cuarentena y lo borra de allí, pase lo que pase. El
 * servidor lo revisa después como cualquier otro archivo.
 */
export async function takeQuarantined(pathname: string, maxBytes: number): Promise<Uint8Array> {
  const token = blobToken();
  if (!token) throw unavailable();
  try {
    const result = await get(pathname, { access: "private", token, useCache: false });
    if (!result || result.statusCode !== 200) throw new ServiceError("datos_invalidos", "No encontramos el archivo subido. Súbalo de nuevo.");
    if (result.blob.size > maxBytes) {
      await result.stream.cancel();
      throw new ServiceError("datos_invalidos", "El archivo debe pesar máximo 20 MB.");
    }
    const reader = result.stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ServiceError("datos_invalidos", "El archivo debe pesar máximo 20 MB.");
      }
      chunks.push(value);
    }
    return new Uint8Array(Buffer.concat(chunks));
  } finally {
    await del(pathname, { token }).catch(() => {});
  }
}

/** Borra lo que quedó en cuarentena sin terminar de subirse. Devuelve cuántos borró. */
export async function removeStaleQuarantine(olderThan: Date) {
  const token = blobToken();
  if (!token) return 0;
  let removed = 0;
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "cuarentena/", token, cursor, limit: 1000 });
    const stale = page.blobs.filter((blob) => blob.uploadedAt < olderThan).map((blob) => blob.pathname);
    if (stale.length) await del(stale, { token });
    removed += stale.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return removed;
}
