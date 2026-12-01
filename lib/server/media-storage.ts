import "server-only";

import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

import { ServiceError } from "./errors";

// Almacén de los archivos públicos del sitio. Por ahora solo existe el local,
// para desarrollo. El almacén público de Vercel Blob se agregará cuando se
// apruebe crearlo. Los archivos privados de clientes nunca van aquí (fase 4).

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

export function isLocalMediaEnabled() {
  return process.env.NODE_ENV !== "production";
}

/** Se llama antes de leer un archivo grande. */
export function requireMediaStorage() {
  if (!isLocalMediaEnabled()) {
    throw new ServiceError("no_disponible", "La carga de archivos todavía no está disponible en internet.");
  }
}

/** Guarda el archivo y devuelve su dirección. Guardar dos veces el mismo contenido no lo cambia. */
export async function storeMedia(sha256: string, extension: MediaExtension, bytes: Uint8Array) {
  requireMediaStorage();
  const name = `${sha256}.${extension}`;
  if (!FILE_PATTERN.test(name)) throw new Error("Nombre de archivo no válido");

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
