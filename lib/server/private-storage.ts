import "server-only";

import { mkdir, open, rm } from "node:fs/promises";
import path from "node:path";

import { ServiceError } from "./errors";

// Almacén de los archivos privados de los clientes, separado del público. Por
// ahora solo existe el local, para desarrollo y con datos ficticios. El almacén
// privado de Vercel Blob se agregará cuando se apruebe crearlo.

const KEY = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

function localFolder() {
  // LOCAL_PRIVATE_DIR: las pruebas usan una carpeta temporal.
  return (
    process.env.LOCAL_PRIVATE_DIR ??
    path.join(/* turbopackIgnore: true */ process.cwd(), ".local", "privado")
  );
}

function localPath(key: string) {
  if (!KEY.test(key)) throw new Error("Identificador de archivo no válido");
  return path.join(/* turbopackIgnore: true */ localFolder(), key);
}

const isEnabled = () => process.env.NODE_ENV !== "production";

/** Se llama antes de leer un archivo grande. */
export function requirePrivateStorage() {
  if (!isEnabled()) {
    throw new ServiceError("no_disponible", "Los archivos privados todavía no están disponibles en internet.");
  }
}

/** Guarda el contenido con un nombre al azar, que no depende de los datos. */
export async function storePrivateFile(bytes: Uint8Array) {
  requirePrivateStorage();
  const key = crypto.randomUUID();
  await mkdir(/* turbopackIgnore: true */ localFolder(), { recursive: true });
  const file = await open(/* turbopackIgnore: true */ localPath(key), "wx");
  try {
    await file.writeFile(bytes);
  } finally {
    await file.close();
  }
  return { storage: "local" as const, key };
}

/** Solo para archivos rechazados o que no alcanzaron a registrarse. */
export async function removePrivateFile(key: string) {
  await rm(/* turbopackIgnore: true */ localPath(key), { force: true });
}

/** Quien lo abre debe cerrarlo. */
export async function openPrivateFile(key: string) {
  requirePrivateStorage();
  return open(/* turbopackIgnore: true */ localPath(key), "r");
}
