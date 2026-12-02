// Pone en su lugar los archivos que falten en Vercel Blob: npm run archivos:restaurar -- carpeta
// Necesita DATABASE_MIGRATION_URL (dueño de la base ya restaurada), BACKUP_KEY y las
// claves de los almacenes. Nunca reemplaza un archivo que exista. Restaure primero la base.

import path from "node:path";

import { loadEnvConfig } from "@next/env";

import { restoreFiles } from "../../lib/server/files-backup";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  const ownerUrl = process.env.DATABASE_MIGRATION_URL;
  if (!ownerUrl) throw new Error("Falta DATABASE_MIGRATION_URL. Vea docs/base-de-datos.md.");
  const folder = process.argv[2] ?? path.join(process.cwd(), ".local", "copias", "archivos");

  const result = await restoreFiles(ownerUrl, folder);
  console.log(`Restaurados ${result.restaurados} archivos; ${result.presentes} ya estaban en su lugar.`);
  if (result.problemas.length) {
    console.error(`Problemas (${result.problemas.length}):\n- ${result.problemas.join("\n- ")}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
