// Copia de los archivos de Vercel Blob: npm run archivos:copia
// Necesita DATABASE_MIGRATION_URL (dueño de la base), BACKUP_KEY y las claves de los
// almacenes (PRIVATE_BLOB_READ_WRITE_TOKEN y PUBLIC_BLOB_READ_WRITE_TOKEN).
// Guarda en .local/copias/archivos solo lo nuevo. Suba la carpeta a un lugar externo
// de la empresa y guarde BACKUP_KEY aparte.

import path from "node:path";

import { loadEnvConfig } from "@next/env";

import { backupFiles } from "../../lib/server/files-backup";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  const ownerUrl = process.env.DATABASE_MIGRATION_URL;
  if (!ownerUrl) throw new Error("Falta DATABASE_MIGRATION_URL. Vea docs/base-de-datos.md.");
  const folder = process.argv[2] ?? path.join(process.cwd(), ".local", "copias", "archivos");

  const result = await backupFiles(ownerUrl, folder);
  console.log(
    `Copia de archivos en ${path.relative(process.cwd(), folder) || folder}: ` +
      `${result.privados.nuevos} privados nuevos (${result.privados.yaEstaban} ya estaban), ` +
      `${result.medios.nuevos} fotos y videos nuevos (${result.medios.yaEstaban} ya estaban).`,
  );
  if (result.problemas.length) {
    console.error(`Problemas (${result.problemas.length}):\n- ${result.problemas.join("\n- ")}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
