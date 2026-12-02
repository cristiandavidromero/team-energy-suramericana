import "server-only";

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { backupKey, decrypt, encrypt, withClient } from "./backup";
import { publicMediaExists, readPublicMedia, storeMedia, type MediaExtension } from "./media-storage";
import { openPrivateStream, privateFileExists, restorePrivateFile, type StorageKind } from "./private-storage";

// Copia de los archivos de Vercel Blob, aparte de la copia de la base:
// - privados/<id>.tecopia: cada archivo de un cliente, cifrado con BACKUP_KEY.
// - medios/<huella>.<webp|mp4>: las fotos y videos públicos del CMS, sin cifrar
//   (ya son públicos).
// Los archivos nunca cambian: cada copia solo agrega los nuevos. Antes de copiar
// o restaurar, el contenido se compara con la huella (SHA-256) que guarda la base.

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const exists = (file: string) => stat(file).then(() => true, () => false);

/** Escribe con otro nombre y luego lo cambia: no quedan copias a medias. */
async function writeAtomic(file: string, data: Buffer) {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    await writeFile(temporary, data, { mode: 0o600, flag: "wx" });
    await rename(temporary, file);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

type PrivateRow = { id: string; storage: StorageKind; key: string; sha256: string; contentType: string };

const MEDIA_NAME = /^\/medios\/([0-9a-f]{64})\.(webp|mp4)$/;

/** Archivos que debe tener la copia, según la base. */
async function inventory(ownerUrl: string) {
  return withClient(ownerUrl, async (client) => {
    const files = await client.query<PrivateRow>(
      `select id, storage, storage_key as key, sha256, content_type as "contentType"
         from project_file where status = 'disponible' order by created_at, id`,
    );
    const media = await client.query<{ urls: (string | null)[] }>(
      "select array[url, poster_url, small_url] as urls from media_asset where storage = 'blob'",
    );
    const names = new Map<string, string>();
    for (const url of media.rows.flatMap((row) => row.urls)) {
      if (!url) continue;
      const match = MEDIA_NAME.exec(new URL(url).pathname);
      // Una dirección con otra forma es un error de la base: se informa.
      names.set(match ? `${match[1]}.${match[2]}` : url, url);
    }
    // Sin la clave de un almacén, todo parecería perdido: mejor detenerse con un mensaje claro.
    if (files.rows.some((file) => file.storage === "blob") && !process.env.PRIVATE_BLOB_READ_WRITE_TOKEN) {
      throw new Error("Falta PRIVATE_BLOB_READ_WRITE_TOKEN, la clave del almacén privado.");
    }
    if (names.size > 0 && !process.env.PUBLIC_BLOB_READ_WRITE_TOKEN) {
      throw new Error("Falta PUBLIC_BLOB_READ_WRITE_TOKEN, la clave del almacén público.");
    }
    return { files: files.rows, media: names };
  });
}

export type FilesBackupResult = {
  privados: { nuevos: number; yaEstaban: number };
  medios: { nuevos: number; yaEstaban: number };
  /** Lo que no se pudo copiar: faltan en el almacén o su contenido no coincide. */
  problemas: string[];
};

/** Copia en `folder` los archivos que todavía no estén allí. Usa la conexión del dueño de la base. */
export async function backupFiles(ownerUrl: string, folder: string, key = backupKey()): Promise<FilesBackupResult> {
  const { files, media } = await inventory(ownerUrl);
  const result: FilesBackupResult = { privados: { nuevos: 0, yaEstaban: 0 }, medios: { nuevos: 0, yaEstaban: 0 }, problemas: [] };

  for (const file of files) {
    const target = path.join(folder, "privados", `${file.id}.tecopia`);
    if (await exists(target)) {
      result.privados.yaEstaban += 1;
      continue;
    }
    let bytes: Buffer;
    try {
      bytes = Buffer.from(await new Response(await openPrivateStream(file.storage, file.key)).arrayBuffer());
    } catch {
      result.problemas.push(`Archivo privado ${file.id}: no está en el almacén.`);
      continue;
    }
    if (sha256(bytes) !== file.sha256) {
      result.problemas.push(`Archivo privado ${file.id}: el contenido no coincide con la base.`);
      continue;
    }
    await writeAtomic(target, encrypt(bytes, key));
    result.privados.nuevos += 1;
  }

  for (const [name, url] of media) {
    const match = /^([0-9a-f]{64})\.(webp|mp4)$/.exec(name);
    if (!match) {
      result.problemas.push(`Foto o video con una dirección inesperada: ${url}`);
      continue;
    }
    const target = path.join(folder, "medios", name);
    if (await exists(target)) {
      result.medios.yaEstaban += 1;
      continue;
    }
    const bytes = await readPublicMedia(name);
    if (!bytes) {
      result.problemas.push(`Foto o video ${name}: no está en el almacén público.`);
      continue;
    }
    if (sha256(bytes) !== match[1]) {
      result.problemas.push(`Foto o video ${name}: el contenido no coincide con su nombre.`);
      continue;
    }
    await writeAtomic(target, bytes);
    result.medios.nuevos += 1;
  }
  return result;
}

export type FilesRestoreResult = {
  restaurados: number;
  presentes: number;
  problemas: string[];
};

/**
 * Pone en su lugar los archivos que falten en los almacenes, desde la copia.
 * Nunca reemplaza un archivo que exista. Restaure primero la base.
 */
export async function restoreFiles(ownerUrl: string, folder: string, key = backupKey()): Promise<FilesRestoreResult> {
  const { files, media } = await inventory(ownerUrl);
  const result: FilesRestoreResult = { restaurados: 0, presentes: 0, problemas: [] };

  for (const file of files) {
    if (await privateFileExists(file.storage, file.key)) {
      result.presentes += 1;
      continue;
    }
    const copy = await readFile(path.join(folder, "privados", `${file.id}.tecopia`)).catch(() => undefined);
    if (!copy) {
      result.problemas.push(`Archivo privado ${file.id}: falta en el almacén y no está en la copia.`);
      continue;
    }
    let bytes: Buffer;
    try {
      bytes = decrypt(copy, key);
    } catch (error) {
      result.problemas.push(`Archivo privado ${file.id}: ${error instanceof Error ? error.message : "copia dañada"}`);
      continue;
    }
    if (sha256(bytes) !== file.sha256) {
      result.problemas.push(`Archivo privado ${file.id}: la copia no coincide con la base.`);
      continue;
    }
    await restorePrivateFile(file.storage, file.key, bytes, file.contentType);
    result.restaurados += 1;
  }

  for (const [name, url] of media) {
    const match = /^([0-9a-f]{64})\.(webp|mp4)$/.exec(name);
    if (!match) continue;
    if (await publicMediaExists(name)) {
      result.presentes += 1;
      continue;
    }
    const bytes = await readFile(path.join(folder, "medios", name)).catch(() => undefined);
    if (!bytes || sha256(bytes) !== match[1]) {
      result.problemas.push(`Foto o video ${name}: falta en el almacén y no está completo en la copia.`);
      continue;
    }
    const stored = await storeMedia(match[1], match[2] as MediaExtension, bytes);
    // Otro almacén tiene otra dirección: la base seguiría apuntando al anterior.
    if (stored.url !== url) result.problemas.push(`Foto o video ${name}: quedó en ${stored.url}, pero la base usa ${url}.`);
    result.restaurados += 1;
  }
  return result;
}
